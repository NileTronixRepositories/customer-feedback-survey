# Optional email and shared email rollout

The login client sends `userName` and `password`. Account email fields are optional and API responses may return `email: null`.

## Release order

1. Deploy the backend version that accepts `userName` and `password` and supports optional email values.
2. Confirm every older backend instance is drained and offline. Do not continue while any instance still expects `userNameOrEmail` or enforces unique emails.
3. Apply the database migration that permits shared email values.
4. Deploy the frontend that sends `userName` and handles `email: null`.

The migration in step 3 is gated on step 2: older instances must not receive traffic after shared emails become valid.
