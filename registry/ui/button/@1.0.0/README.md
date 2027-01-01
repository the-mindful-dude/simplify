# Button

A native, accessible button primitive with primary, secondary and ghost treatments.

## Usage

Import the source asset and choose a visual variant. Native button attributes, keyboard behavior and form semantics are preserved.

```tsx
<Button type="submit" variant="primary" disabled={isPending}>
  Save changes
</Button>
```

The component consumes Simplify semantic CSS variables. Include the mapped stylesheet in the same build pipeline as the component.
