# helpers.py: small helper for showing prices.


def format_price(cents):
    """Turn a price in cents into text, for example 450 becomes $4.50."""
    return f"${cents / 100:.2f}"
