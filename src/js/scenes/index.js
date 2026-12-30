/**
 * The drawn scenes of the pages, by the name in `data-scene`. Each module exports
 * `start(section, { software })`; it is loaded when its section is about two screens away. If it
 * throws, the section keeps its still picture (class « is-still »).
 */
export const SCENES = {
  capot: () => import('./capot.js'),
};
