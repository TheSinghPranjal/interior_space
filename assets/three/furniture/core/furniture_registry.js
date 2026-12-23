/* global FurnitureModelKit, FurnitureMaterials */
/**
 * Maps furniture ids to model builders. Model files register themselves, so the
 * room renderer never needs to know which furniture exists.
 */
(function (global) {
  'use strict';

  const FEET_TO_METRES = 0.3048;
  const builders = new Map();

  /**
   * @param {string} id `FurnitureType` or `PremiumCatalogId` name from Dart.
   * @param {function(ModelBuilder, object)} build Receives the builder and
   *   `{ item, w, h, d, palette, premium, random }` with sizes in metres.
   */
  function register(id, build) {
    if (builders.has(id)) throw new Error(`Furniture model "${id}" registered twice`);
    builders.set(id, build);
  }

  /** Draws a registered model into another one, e.g. chairs around a table. */
  function draw(id, model, context) {
    builders.get(id)(model, context);
  }

  /**
   * Builds an item as a THREE.Group standing on the floor at the origin.
   * @param {object} item Furniture payload from the scene JSON.
   * @param {{premium: boolean, textureUrl: ?string, loadTexture: function}} options
   */
  function build(item, options) {
    const id = [item.premiumCatalogId, item.type].find((key) => builders.has(key)) || 'generic';
    const premium = options.premium || !!item.premiumCatalogId;
    const model = new FurnitureModelKit.ModelBuilder();
    draw(id, model, {
      item,
      w: item.width * FEET_TO_METRES,
      h: item.height * FEET_TO_METRES,
      d: item.depth * FEET_TO_METRES,
      premium,
      random: FurnitureModelKit.seededRandom(item.id || id),
      palette: FurnitureMaterials.createPalette({
        color: item.color,
        materialPreset: item.materialPreset,
        textureUrl: options.textureUrl,
        loadTexture: options.loadTexture,
        premium,
      }),
    });
    return model.build(id);
  }

  register('generic', (m, { w, h, d, palette }) => {
    m.box(w, h, d, palette.primary('wood'), [0, h / 2, 0], { r: 0.02 });
  });

  global.FurnitureRegistry = { register, draw, build, ids: () => [...builders.keys()] };
})(typeof window !== 'undefined' ? window : global);
