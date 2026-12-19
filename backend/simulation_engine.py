
def simulate_failure(graph, failed_service):
    if failed_service not in graph:
        raise ValueError(f"Service '{failed_service}' not found")

    # Find services that depend on the failed service
    reverse_graph = graph.reverse()
    # Calculate dependency propagation depth
    dependency_levels = __import__("networkx").single_source_shortest_path_length(
        reverse_graph,
        failed_service
    )

    dependency_depth = max(dependency_levels.values(), default=0)
    affected = list(
        __import__("networkx").descendants(
            reverse_graph, failed_service
        )
    )

    affected_services = [failed_service] + affected
    # Generate dynamic recovery order
    recovery_order = list(
        reversed(
            list(__import__("networkx").topological_sort(graph))
        )
    )

    recovery_priority = [
        service for service in recovery_order
        if service in affected_services
    ]
    unaffected_services = [
        service for service in graph.nodes()
        if service not in affected_services
    ]
    # Identify possible root cause
    if len(affected_services) > 1:
        root_cause = (
            f"The {failed_service} service failed, causing "
            f"dependent services to become unavailable."
        )
    else:
        root_cause = (
            f"The {failed_service} service failed. "
            f"No other dependent services were affected."
        )

    investigation_steps = []

    if "database" in failed_service.lower():
        investigation_steps = [
            "Check database server availability.",
            "Verify database connection settings.",
            "Inspect database logs and connection pool usage."
        ]

    elif "backend" in failed_service.lower():
        investigation_steps = [
            "Check backend server health.",
            "Verify API availability.",
            "Inspect backend application logs."
        ]

    elif "frontend" in failed_service.lower():
        investigation_steps = [
            "Check frontend application availability.",
            "Verify backend API connectivity.",
            "Inspect frontend application logs."
        ]

    else:
        investigation_steps = [
            f"Check {failed_service} service health.",
            "Inspect service logs.",
            "Verify dependency connectivity."
        ]
    return {
        "failed_service": failed_service,
        "affected_services": affected_services,
        "unaffected_services": unaffected_services,
        "total_affected": len(affected_services),
        "dependency_depth": dependency_depth,
        "recovery_priority": recovery_priority,
        "possible_root_cause": root_cause,
        "investigation_steps": investigation_steps,
        "risk_level": (
    "CRITICAL"
    if sum(
        {"database": 5, "backend": 3, "frontend": 1}.get(
            service.lower(), 1
        )
        for service in affected_services
    ) / sum(
        {"database": 5, "backend": 3, "frontend": 1}.get(
            service.lower(), 1
        )
        for service in graph.nodes()
    ) * 100 >= 75
    else "HIGH"
    if sum(
        {"database": 5, "backend": 3, "frontend": 1}.get(
            service.lower(), 1
        )
        for service in affected_services
    ) / sum(
        {"database": 5, "backend": 3, "frontend": 1}.get(
            service.lower(), 1
        )
        for service in graph.nodes()
    ) * 100 >= 50
    else "MEDIUM"
    if sum(
        {"database": 5, "backend": 3, "frontend": 1}.get(
            service.lower(), 1
        )
        for service in affected_services
    ) / sum(
        {"database": 5, "backend": 3, "frontend": 1}.get(
            service.lower(), 1
        )
        for service in graph.nodes()
    ) * 100 >= 25
    else "LOW"
)
    }
