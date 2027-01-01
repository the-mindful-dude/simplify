import { Button } from '../src/button';

export default function ButtonPreview() {
  return (
    <div>
      <Button>Primary action</Button>
      <Button variant="secondary">Secondary action</Button>
      <Button variant="ghost">Tertiary action</Button>
    </div>
  );
}
