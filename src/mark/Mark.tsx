import { WAVE } from './geometry';
import { Prsn } from './Person';

export const Mark = (prps: { cls?: string; ttl?: string }) => <Prsn pose={WAVE} {...prps} />;
