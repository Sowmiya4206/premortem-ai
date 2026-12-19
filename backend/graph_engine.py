
import networkx as nx


def build_dependency_graph(analysis_result):

    graph = nx.DiGraph()

    # Add infrastructure services as nodes
    for service in analysis_result["services"]:
        graph.add_node(service)

    # Add service dependencies as directed edges
    for dependency in analysis_result["dependencies"]:
        source = dependency["service"]
        target = dependency["depends_on"]

        graph.add_edge(source, target)

    return graph


def get_graph_details(graph):

    return {
        "nodes": list(graph.nodes()),
        "edges": [
            {
                "from": source,
                "to": target
            }
            for source, target in graph.edges()
        ],
        "total_nodes": graph.number_of_nodes(),
        "total_edges": graph.number_of_edges(),
        "is_acyclic": nx.is_directed_acyclic_graph(graph)
    }
