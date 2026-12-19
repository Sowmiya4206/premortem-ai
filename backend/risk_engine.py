
def calculate_risk(simulation_result, memory_context=None):
    total_affected = simulation_result["total_affected"]

    total_services = (
        total_affected +
        len(simulation_result["unaffected_services"])
    )

    affected_services = simulation_result.get(
        "affected_services", []
    )

    # Service criticality weights
    criticality_weights = {
        "database": 5,
        "backend": 3,
        "frontend": 1
    }

    # Calculate weighted impact
    # Get dependency propagation depth
    dependency_depth = simulation_result.get(
        "dependency_depth", 0
    )
    all_services = (
        simulation_result["affected_services"]
        + simulation_result["unaffected_services"]
    )

    total_weight = sum(
        criticality_weights.get(service.lower(), 1)
        for service in all_services
    )

    affected_weight = sum(
        criticality_weights.get(service.lower(), 1)
        for service in affected_services
    )

    impact_score = (
        affected_weight / total_weight
    ) * 100 if total_weight else 0

    # Determine risk level
    if impact_score >= 75:
        risk_level = "CRITICAL"
    elif impact_score >= 50:
        risk_level = "HIGH"
    elif impact_score >= 25:
        risk_level = "MEDIUM"
    else:
        risk_level = "LOW"

    recommendation = (
        "Immediate mitigation required"
        if risk_level in ["CRITICAL", "HIGH"]
        else "Monitor and prepare recovery plan"
    )

    # Memory-based recovery recommendations
    memory_recommendations = []
    recovery_actions = set()
    historical_database_recovery = False

    for item in memory_context or []:
        text = item.get("text", "").lower()
        # Skip database recovery memories when database is not affected
        if (
            "database" in text
            and ("restart" in text or "restored" in text)
            and "database" not in affected_services
        ):
            continue

        if "database" in text and (
            "restart" in text or "restored" in text
        ):
            if "restored" in text:
                historical_database_recovery = True
                recovery_actions.add(
                    "Historical recovery evidence: Restarting the "
                    "database successfully restored dependent services. "
                    "Consider this recovery action and verify database "
                    "health and dependent service connectivity."
                )
            else:
                recovery_actions.add(
                    "Previous incidents suggest restarting the "
                    "database and verifying its connection "
                    "with dependent services."
                )

        if not historical_database_recovery and "backend" in text and (
            "restart" in text or "restored" in text
        ):
            recovery_actions.add(
                "Previous incidents suggest restarting "
                "the backend and checking its API health."
            )

        if not historical_database_recovery and "frontend" in text and (
            "restart" in text or "restored" in text
        ):
            recovery_actions.add(
                "Previous incidents suggest restarting "
                "the frontend and verifying service availability."
            )

        if "rollback" in text:
            recovery_actions.add(
                "Previous incidents suggest evaluating "
                "a rollback to the last stable version."
            )

    # Fallback recovery guidance
    if not recovery_actions:
        if "database" in affected_services:
            recovery_actions.add(
                "Check database availability, connection "
                "settings, and service health before restoring "
                "dependent services."
            )

        if "backend" in affected_services:
            recovery_actions.add(
                "Verify backend API health and database "
                "connectivity before restoring frontend access."
            )

        if "frontend" in affected_services:
            recovery_actions.add(
                "Verify frontend availability after confirming "
                "the backend service is healthy."
            )

    memory_recommendations.extend(sorted(recovery_actions))

        # Dynamic recovery priority from infrastructure graph
    recovery_priority = []

    dynamic_order = simulation_result.get(
        "recovery_priority", []
    )

    for index, service in enumerate(dynamic_order, start=1):
        recovery_priority.append(
            f"Priority {index}: Recover {service} and verify service health."
        )
    # Preventive lessons
    preventive_lessons = []

    if "database" in affected_services:
        preventive_lessons.extend([
            "Configure database health monitoring and downtime alerts.",
            "Set appropriate database connection pool limits.",
            "Maintain regular database backups and test recovery procedures."
        ])

    if "backend" in affected_services:
        preventive_lessons.extend([
            "Monitor backend API health and response times.",
            "Configure automatic alerts for backend service failures."
        ])

    if "frontend" in affected_services:
        preventive_lessons.extend([
            "Monitor frontend availability.",
            "Configure alerts for frontend-to-backend connectivity failures."
        ])

    return {
        "impact_score": round(impact_score, 2),
        "dependency_depth": dependency_depth,
        "risk_level": risk_level,
        "affected_services": total_affected,
        "total_services": total_services,
        "recommendation": recommendation,
        "memory_recommendations": memory_recommendations,
        "recovery_priority": recovery_priority,
        "preventive_lessons": preventive_lessons
    }
