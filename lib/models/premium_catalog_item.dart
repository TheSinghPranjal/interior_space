import 'package:flutter/material.dart';

import 'enums.dart';

/// Premium-only catalog entries — separate from standard [FurnitureType] chips.
enum PremiumCatalogId {
  bathtubWithWater,
  bathtubVintage,
  pottedPlant,
  indoorPlant,
  monstera,
  luxuryBed,
  sedanCar,
  suvCar,
  hatchbackCar,
  sportsCar,
  chesterfieldSofa,
  loungeChair,
  grandPiano,
  snakePlant,
  arecaPalm,
  flowerVase,
}

class PremiumCatalogDefinition {
  const PremiumCatalogDefinition({
    required this.id,
    required this.name,
    required this.baseType,
    required this.icon,
    required this.width,
    required this.height,
    required this.depth,
    required this.color,
    this.carBodyStyle,
  });

  final PremiumCatalogId id;
  final String name;
  final FurnitureType baseType;
  final IconData icon;
  final double width;
  final double height;
  final double depth;
  final String color;

  /// Set for cars only.
  final CarBodyStyle? carBodyStyle;

  String get idKey => id.name;

  /// Studio render of the 3D model, produced by `scripts/render_previews.js`.
  String get previewAsset => 'assets/catalog/$idKey.png';
}

extension PremiumCatalogIdLookup on PremiumCatalogId {
  PremiumCatalogDefinition get definition =>
      premiumFurnitureCatalog.firstWhere((d) => d.id == this);
}

/// All premium catalog items shown in the Add More panel.
const premiumFurnitureCatalog = <PremiumCatalogDefinition>[
  PremiumCatalogDefinition(
    id: PremiumCatalogId.bathtubWithWater,
    name: 'Bathtub with Water',
    baseType: FurnitureType.bathtub,
    icon: Icons.bathtub_outlined,
    width: 2.8,
    height: 2.2,
    depth: 5.2,
    color: '#FAFAFA',
  ),
  PremiumCatalogDefinition(
    id: PremiumCatalogId.bathtubVintage,
    name: 'Bathtub Vintage',
    baseType: FurnitureType.bathtub,
    icon: Icons.bathtub_outlined,
    width: 3.0,
    height: 2.4,
    depth: 5.5,
    color: '#FFF8E1',
  ),
  PremiumCatalogDefinition(
    id: PremiumCatalogId.pottedPlant,
    name: 'Potted Plant',
    baseType: FurnitureType.flowerPot,
    icon: Icons.local_florist_outlined,
    width: 1.4,
    height: 3.0,
    depth: 1.4,
    color: '#BF360C',
  ),
  PremiumCatalogDefinition(
    id: PremiumCatalogId.indoorPlant,
    name: 'Indoor Plant',
    baseType: FurnitureType.flowerPot,
    icon: Icons.yard_outlined,
    width: 1.6,
    height: 3.5,
    depth: 1.6,
    color: '#78909C',
  ),
  PremiumCatalogDefinition(
    id: PremiumCatalogId.monstera,
    name: 'Monstera',
    baseType: FurnitureType.flowerPot,
    icon: Icons.eco_outlined,
    width: 1.8,
    height: 4.2,
    depth: 1.8,
    color: '#9E9E9E',
  ),
  PremiumCatalogDefinition(
    id: PremiumCatalogId.snakePlant,
    name: 'Snake Plant',
    baseType: FurnitureType.flowerPot,
    icon: Icons.grass_outlined,
    width: 1.2,
    height: 3.0,
    depth: 1.2,
    color: '#E9E4DA',
  ),
  PremiumCatalogDefinition(
    id: PremiumCatalogId.arecaPalm,
    name: 'Areca Palm',
    baseType: FurnitureType.flowerPot,
    icon: Icons.park_outlined,
    width: 3.0,
    height: 5.5,
    depth: 3.0,
    color: '#A67C52',
  ),
  PremiumCatalogDefinition(
    id: PremiumCatalogId.flowerVase,
    name: 'Flower Vase',
    baseType: FurnitureType.flowerPot,
    icon: Icons.local_florist_outlined,
    width: 1.0,
    height: 1.8,
    depth: 1.0,
    color: '#5D7B8C',
  ),
  PremiumCatalogDefinition(
    id: PremiumCatalogId.luxuryBed,
    name: 'Luxury Bed',
    baseType: FurnitureType.bed,
    icon: Icons.king_bed_outlined,
    width: 6.5,
    height: 3.0,
    depth: 6.8,
    color: '#5D4037',
  ),
  PremiumCatalogDefinition(
    id: PremiumCatalogId.chesterfieldSofa,
    name: 'Chesterfield Sofa',
    baseType: FurnitureType.sofa,
    icon: Icons.weekend_outlined,
    width: 7.2,
    height: 2.6,
    depth: 3.1,
    color: '#6B2F1F',
  ),
  PremiumCatalogDefinition(
    id: PremiumCatalogId.loungeChair,
    name: 'Lounge Chair',
    baseType: FurnitureType.armchair,
    icon: Icons.chair_outlined,
    width: 2.8,
    height: 2.9,
    depth: 2.8,
    color: '#1F1F21',
  ),
  PremiumCatalogDefinition(
    id: PremiumCatalogId.grandPiano,
    name: 'Grand Piano',
    baseType: FurnitureType.piano,
    icon: Icons.piano,
    width: 5.0,
    height: 5.0,
    depth: 6.0,
    color: '#121214',
  ),
  PremiumCatalogDefinition(
    id: PremiumCatalogId.sedanCar,
    name: 'Sedan Car',
    baseType: FurnitureType.car,
    icon: Icons.directions_car_outlined,
    width: 6.0,
    height: 4.8,
    depth: 15.0,
    color: '#1E3A5F',
    carBodyStyle: CarBodyStyle.sedan,
  ),
  PremiumCatalogDefinition(
    id: PremiumCatalogId.suvCar,
    name: 'SUV Car',
    baseType: FurnitureType.car,
    icon: Icons.directions_car_filled_outlined,
    width: 6.3,
    height: 5.7,
    depth: 15.2,
    color: '#4A5A44',
    carBodyStyle: CarBodyStyle.suv,
  ),
  PremiumCatalogDefinition(
    id: PremiumCatalogId.hatchbackCar,
    name: 'Hatchback Car',
    baseType: FurnitureType.car,
    icon: Icons.directions_car_outlined,
    width: 5.8,
    height: 4.9,
    depth: 13.2,
    color: '#B3261E',
    carBodyStyle: CarBodyStyle.hatchback,
  ),
  PremiumCatalogDefinition(
    id: PremiumCatalogId.sportsCar,
    name: 'Sports Car',
    baseType: FurnitureType.car,
    icon: Icons.sports_motorsports_outlined,
    width: 6.3,
    height: 4.1,
    depth: 14.6,
    color: '#E0A100',
    carBodyStyle: CarBodyStyle.sports,
  ),
];

PremiumCatalogDefinition? premiumCatalogByIdKey(String? key) {
  if (key == null || key.isEmpty) return null;
  for (final item in premiumFurnitureCatalog) {
    if (item.idKey == key) return item;
  }
  return null;
}

PremiumCatalogDefinition premiumCatalogForCar(CarBodyStyle style) =>
    premiumFurnitureCatalog.firstWhere((d) => d.carBodyStyle == style);
