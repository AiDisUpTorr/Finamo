"""Domain business logic services for Finamo (microservice-ready boundaries)."""


class ServiceValidationError(ValueError):
    """Raised when user input violates domain validation rules."""
