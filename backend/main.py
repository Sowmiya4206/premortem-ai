
from datetime import datetime
from fastapi import FastAPI, UploadFile, File, HTTPException, Form
from infrastructure import analyze_infrastructure
from graph_engine import build_dependency_graph, get_graph_details
from simulation_engine import simulate_failure
from risk_engine import calculate_risk
from memory_engine import store_incident, recall_incidents
from fastapi.middleware.cors import CORSMiddleware
from difflib import SequenceMatcher

app = FastAPI(
    title="PreMortem AI",
    description="Memory-Driven Failure Simulation and Risk Prediction Platform",
    version="1.0.0"
)
def is_actionable_memory(memory_text):
    text = memory_text.lower()

    action_keywords = [
        "restart",
        "restarting",
        "restored",
        "rollback",
        "rolled back",
        "recovered",
        "recovery action",
        "resolved by",
        "fixed by",
        "reconfigured",
        "reconnected",
        "failover",
        "backup",
        "rebuilt",
        "replaced",
        "patched",
        "root cause",
        "lesson learned",
        "preventive action"
    ]

    return any(
        keyword in text
        for keyword in action_keywords
    )
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {
        "message": "Welcome to PreMortem AI!",
        "status": "Backend is running"
    }

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat()
    }

@app.post("/analyze-infrastructure")
async def analyze_config(file: UploadFile = File(...)):

    if not file.filename.endswith((".yaml", ".yml")):
        raise HTTPException(
            status_code=400,
            detail="Please upload a YAML file"
        )

    try:
        content = await file.read()
        result = analyze_infrastructure(
            content.decode("utf-8")
        )
        return result

    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

@app.post("/analyze-graph")
async def analyze_graph(file: UploadFile = File(...)):

    try:
        content = await file.read()

        analysis = analyze_infrastructure(
            content.decode("utf-8")
        )

        graph = build_dependency_graph(analysis)

        result = get_graph_details(graph)

        return result

    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

@app.post("/simulate-failure")
async def run_failure_simulation(
    file: UploadFile = File(...),
    failed_service: str = Form(...)
):
    try:
        content = await file.read()

        analysis = analyze_infrastructure(
            content.decode("utf-8")
        )

        graph = build_dependency_graph(analysis)

        result = simulate_failure(
            graph,
            failed_service
        )

        return result

    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )


@app.post("/assess-risk")
async def assess_risk(
    file: UploadFile = File(...),
    failed_service: str = Form(...)
):
    try:
        content = await file.read()

        analysis = analyze_infrastructure(
            content.decode("utf-8")
        )

        graph = build_dependency_graph(analysis)

        simulation = simulate_failure(
            graph,
            failed_service
        )

        memory = await recall_incidents(
            f"Previous incidents related to {failed_service} failure"
        )
        print("RAW HINDSIGHT MEMORY:", memory)
        print("MEMORY RESPONSE:", memory)
        print("MEMORY RESULTS:", getattr(memory, "results", None))
        raw_memories = []

        for item in getattr(memory, "results", []):
            if isinstance(item, dict):
                memory_type = item.get("type", "unknown")
                memory_text = item.get("text", str(item))
            else:
                memory_type = getattr(item, "type", "unknown")
                memory_text = getattr(item, "text", str(item))

            raw_memories.append({
                "type": memory_type,
                "text": memory_text
            })

        # Remove semantically similar historical memories
        memory_context = []

        stop_words = {
            "the", "a", "an", "is", "was", "were", "of",
            "on", "in", "and", "to", "for", "with", "as",
            "this", "that", "which", "it", "by", "from"
        }

        for item in raw_memories:
            current_text = item["text"].lower()

            # Identify the service targeted by the historical recovery action
            recovery_service = None

            for service in ["database", "backend", "frontend"]:
                if (
                    f"restart the {service}" in current_text
                    or f"restarting the {service}" in current_text
                    or f"{service} restored" in current_text
                    or f"{service} recovery" in current_text
                ):
                    recovery_service = service
                    break

            # Skip recovery memories unrelated to currently affected services
            affected_service_names = {
                service.lower()
                for service in simulation["affected_services"]
            }

            if (
                recovery_service
                and recovery_service not in affected_service_names
            ):
                continue

            # Keep only meaningful historical experiences
            if not is_actionable_memory(current_text):
                continue
            current_words = {
                word.strip(".,:;()|")
                for word in current_text.split()
                if word.strip(".,:;()|") not in stop_words
            }

            if not current_words:
                continue

            generic_phrases = [
                "immediate mitigation is required",
                "immediate mitigation required",
                "critical risk level",
                "failure simulation",
                "failure was classified as critical",
                "impact score",
                "requiring immediate mitigation",
                "risk level",
                "recommendation"
            ]

            if any(phrase in current_text for phrase in generic_phrases):
                continue
            is_duplicate = False

            for existing in memory_context:
                existing_words = {
                    word.strip(".,:;()|")
                    for word in existing["text"].lower().split()
                    if word.strip(".,:;()|") not in stop_words
                }

                common_words = current_words & existing_words
                all_words = current_words | existing_words

                similarity = len(common_words) / len(all_words)

                if similarity > 0.30:
                    is_duplicate = True
                    break

            if not is_duplicate:
                memory_context.append(item)

            if len(memory_context) >= 5:
                break

        risk = calculate_risk(
            simulation,
            memory_context=memory_context
        )

        await store_incident(
            f"""
            Failure Simulation:
            Failed Service: {failed_service}
            Affected Services: {simulation['affected_services']}
            Risk Level: {risk['risk_level']}
            Impact Score: {risk['impact_score']}
            Recommendation: {risk['recommendation']}
            """
        )

        return {
            "simulation": simulation,
            "risk_assessment": risk,
            "memory_context": memory_context
        }

    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

@app.post("/compare-memory")
async def compare_memory(
    file: UploadFile = File(...),
    failed_service: str = Form(...)
):
    try:
        content = await file.read()

        analysis = analyze_infrastructure(
            content.decode("utf-8")
        )

        graph = build_dependency_graph(analysis)

        simulation = simulate_failure(
            graph,
            failed_service
        )

        # BEFORE MEMORY
        before_risk = calculate_risk(
            simulation,
            memory_context=[]
        )

        # AFTER MEMORY
        memory = await recall_incidents(
            f"Previous incidents related to {failed_service} failure"
        )

        memory_context = []
        seen_memories = []

        for item in getattr(memory, "results", []):
            if isinstance(item, dict):
                memory_type = item.get("type", "unknown")
                memory_text = item.get("text", str(item))
            else:
                memory_type = getattr(item, "type", "unknown")
                memory_text = getattr(item, "text", str(item))

            normalized_text = " ".join(memory_text.lower().split())
            
            if not normalized_text:
                continue
            # Keep only meaningful historical experiences
            if not is_actionable_memory(memory_text):
                continue
            generic_markers = [
                "failure simulation:",
                "failed service:",
                "affected services:",
                "risk level:",
                "impact score:",
                "recommendation:"
            ]
            if sum(marker in normalized_text for marker in generic_markers) >= 3:
                continue
            is_duplicate = any(
                SequenceMatcher(None, normalized_text, previous).ratio() > 0.82
                for previous in seen_memories
            )

            if is_duplicate:
                continue

            seen_memories.append(normalized_text)

            memory_context.append({
                "type": memory_type,
                "text": memory_text
            })

            if len(memory_context) >= 5:
                break

        after_risk = calculate_risk(
            simulation,
            memory_context=memory_context
        )

        return {
            "before_memory": before_risk,
            "after_memory": after_risk,
            "recalled_memories": memory_context
        }

    except Exception as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )
