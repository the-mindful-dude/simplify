import { Button } from '../src/button';

export function BasicButtonExample() {
  return <Button onClick={() => console.info('Saved')}>Save</Button>;
}
