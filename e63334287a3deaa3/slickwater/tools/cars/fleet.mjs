/*
 * The fleet: every kind of car as its design. All makes are invented. The families are in kinds/: saloons, SUVs and hatchbacks, vans, trucks,
 * and what runs on two wheels. To add one, start from the nearest and change its lines; what each number means is explained at the first
 * (the saloon in kinds/saloons.mjs, and shape.mjs). Then: node tools/cars/bake.mjs <name>.
 */
import * as saloons from './kinds/saloons.mjs';
import * as suvs from './kinds/suvs.mjs';
import * as small from './kinds/small.mjs';
import * as big from './kinds/big.mjs';
import * as heavy from './kinds/heavy.mjs';
import * as two from './kinds/two.mjs';
import * as hero from './kinds/hero.mjs';
import * as boats from './kinds/boats.mjs';
import * as helis from './kinds/helis.mjs';
import * as street from './kinds/street.mjs';
import * as story from './kinds/story.mjs';
export const KINDS = Object.assign({}, saloons.KINDS, suvs.KINDS, small.KINDS, big.KINDS, heavy.KINDS, two.KINDS, hero.KINDS, story.KINDS, street.KINDS, boats.KINDS, helis.KINDS);
