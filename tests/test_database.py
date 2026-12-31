
from unittest.mock import MagicMock, patch

from app.database import get_db


def test_get_db_creates_and_closes_session():
    # Create a mock database session
    mock_db = MagicMock()

    # Replace SessionLocal with our mock
    with patch("app.database.SessionLocal", return_value=mock_db):

        # Execute the database dependency
        db_generator = get_db()

        # Get the database session
        db = next(db_generator)

        # Verify the returned session
        assert db is mock_db

        # Close the generator to trigger finally block
        try:
            next(db_generator)
        except StopIteration:
            pass

        # Verify that the session was closed
        mock_db.close.assert_called_once()


def test_get_db_closes_session_after_exception():
    # Create a mock database session
    mock_db = MagicMock()

    with patch("app.database.SessionLocal", return_value=mock_db):

        db_generator = get_db()

        # Start the generator
        db = next(db_generator)

        assert db is mock_db

        # Simulate an exception during request processing
        try:
            db_generator.throw(RuntimeError("Database error"))
        except RuntimeError:
            pass

        # Verify session cleanup
        mock_db.close.assert_called_once()
