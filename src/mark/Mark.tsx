import { WAVE } from './geometry';
import { Person } from './Person';

export const Mark = (props: { className?: string; title?: string }) => <Person pose={WAVE} {...props} />;
