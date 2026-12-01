import * as wall from './wall.js';
import * as frontier from './frontier.js';
import * as lengths from './lengths.js';
for (const [id, w] of Object.entries({ wall, frontier, lengths })) w.mount(document.getElementById(id));
