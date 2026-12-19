
import yaml


def analyze_infrastructure(file_content: str):
    data = yaml.safe_load(file_content)

    if not isinstance(data, dict):
        raise ValueError("Invalid YAML configuration")

    services = data.get("services", {})

    if not isinstance(services, dict):
        raise ValueError("Services section is missing or invalid")

    service_names = list(services.keys())
    dependencies = []

    for service_name, config in services.items():
        if not isinstance(config, dict):
            continue

        depends_on = config.get("depends_on", [])

        if isinstance(depends_on, dict):
            depends_on = list(depends_on.keys())

        for dependency in depends_on:
            dependencies.append({
                "service": service_name,
                "depends_on": dependency
            })

    return {
        "total_services": len(service_names),
        "services": service_names,
        "dependencies": dependencies
    }
