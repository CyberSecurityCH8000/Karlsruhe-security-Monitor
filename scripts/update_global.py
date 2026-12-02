"""Compatible entry point; all validation and atomic writes share one implementation."""
from refresh_public_data import main
if __name__ == '__main__': raise SystemExit(main(['gdacs']))
