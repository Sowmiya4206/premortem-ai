
from memory_engine import (
    create_memory_bank,
    store_incident,
    recall_incidents
)

try:
    # Create memory bank
    bank = create_memory_bank()
    print("Memory bank created successfully!")

    # Store first incident
    store_incident(
        "Database failure caused backend and frontend services "
        "to become unavailable. Restarting the database restored "
        "the dependent services."
    )
    print("Incident stored successfully!")

    # Recall previous incident
    result = recall_incidents(
        "What happens when the database fails?"
    )

    print("\nRecalled memories:")
    for memory in result.results:
        print(memory.text)

except Exception as error:
    print("Hindsight error:", error)
