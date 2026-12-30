"""Adapters implementing the intelligence application ports (docs/03 section 4).

Everything here is a concrete, swappable implementation detail: an in-memory
repository for the current slice and a registry of synthetic MOCK documents for
development. None of it carries real PII (docs/03 section 11).
"""
