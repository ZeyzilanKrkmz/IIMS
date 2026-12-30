"""Evaluation layer: join reference labels with predictions and compute metrics.

docs/08 sections 8-9. Pure and deterministic; it never calls a validator, never
sees raw PII, and keeps the binary scoring strictly separate from coverage /
availability accounting (a review or missing prediction is NOT a wrong answer).
"""
