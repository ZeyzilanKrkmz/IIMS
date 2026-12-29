"""Deterministic, lossless-where-possible normalization helpers (docs/07 section 6).

These helpers never silently repair an invalid raw value into a valid one; they
either report a normalized representation or signal that the value is not valid.
"""
