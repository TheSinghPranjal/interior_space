import 'enums.dart';

/// Starting size, look and editing limits of a [FurnitureType]. Sizes in feet.
class FurnitureSpec {
  const FurnitureSpec({
    required this.width,
    required this.height,
    required this.depth,
    required this.color,
    this.variant,
    this.materialPreset,
    this.heightFromFloor = 0,
    this.minHeight = 1,
    this.maxWidth = 12,
    this.maxHeight = 9,
    this.maxDepth = 8,
    this.isCatalogOnly = false,
    this.isFloorCovering = false,
  });

  final double width;
  final double height;
  final double depth;
  final String color;
  final String? variant;
  final FurnitureMaterialPreset? materialPreset;
  final double heightFromFloor;

  final double minHeight;
  final double maxWidth;
  final double maxHeight;
  final double maxDepth;

  /// Offered through the premium catalog instead of the standard chips.
  final bool isCatalogOnly;

  /// Lies flat, so other furniture is drawn on top of it.
  final bool isFloorCovering;
}

extension FurnitureTypeSpec on FurnitureType {
  FurnitureSpec get spec => switch (this) {
        FurnitureType.bed =>
          const FurnitureSpec(width: 6.5, height: 2.5, depth: 6.5, color: '#5D4037'),
        FurnitureType.sofa =>
          const FurnitureSpec(width: 7.0, height: 3.0, depth: 3.0, color: '#455A64'),
        FurnitureType.table =>
          const FurnitureSpec(width: 4.0, height: 2.5, depth: 2.5, color: '#6D4C41'),
        FurnitureType.diningTable => FurnitureSpec(
            width: 5.0,
            height: 2.5,
            depth: 3.0,
            color: '#6D4C41',
            variant: DiningTableShape.rectangular.name,
            materialPreset: FurnitureMaterialPreset.wood,
          ),
        FurnitureType.tvUnit =>
          const FurnitureSpec(width: 5.0, height: 2.0, depth: 1.5, color: '#37474F'),
        FurnitureType.chair =>
          const FurnitureSpec(width: 2.0, height: 3.0, depth: 2.0, color: '#78909C'),
        FurnitureType.wardrobe =>
          const FurnitureSpec(width: 6.0, height: 7.0, depth: 2.0, color: '#6D4C41'),
        FurnitureType.storageUnit => FurnitureSpec(
            width: 2.0,
            height: 3.0,
            depth: 1.5,
            color: '#558B2F',
            variant: StorageUnitStyle.singleDoor.name,
            materialPreset: FurnitureMaterialPreset.wood,
          ),
        FurnitureType.kitchenChimney => FurnitureSpec(
            width: 3.0,
            height: 2.5,
            depth: 1.2,
            color: '#C4C8CC',
            variant: KitchenChimneyStyle.wallMounted.name,
            materialPreset: FurnitureMaterialPreset.stainlessSteel,
            heightFromFloor: 5.5,
          ),
        FurnitureType.sink =>
          const FurnitureSpec(width: 2.5, height: 3.2, depth: 1.8, color: '#78909C'),
        FurnitureType.toilet =>
          const FurnitureSpec(width: 1.6, height: 2.8, depth: 2.6, color: '#FAFAFA'),
        FurnitureType.washingMachine =>
          const FurnitureSpec(width: 2.2, height: 3.0, depth: 2.5, color: '#ECEFF1'),
        FurnitureType.bathtub =>
          const FurnitureSpec(width: 2.5, height: 2.0, depth: 5.0, color: '#FAFAFA'),
        FurnitureType.flowerPot =>
          const FurnitureSpec(width: 1.2, height: 2.5, depth: 1.2, color: '#BF360C'),
        FurnitureType.fridge =>
          const FurnitureSpec(width: 2.5, height: 5.5, depth: 2.5, color: '#ECEFF1'),
        FurnitureType.shoeRack =>
          const FurnitureSpec(width: 3.5, height: 3.0, depth: 1.2, color: '#6D4C41'),
        FurnitureType.car => FurnitureSpec(
            width: CarBodyStyle.sedan.size.width,
            height: CarBodyStyle.sedan.size.height,
            depth: CarBodyStyle.sedan.size.depth,
            color: '#1E3A5F',
            variant: CarBodyStyle.sedan.name,
            materialPreset: FurnitureMaterialPreset.glossy,
            maxWidth: 10,
            maxHeight: 8,
            maxDepth: 22,
            isCatalogOnly: true,
          ),
        FurnitureType.armchair =>
          const FurnitureSpec(width: 3.0, height: 3.0, depth: 3.0, color: '#8A6F5A'),
        FurnitureType.sectionalSofa => const FurnitureSpec(
            width: 9.0, height: 2.9, depth: 6.0, color: '#8D99A6', maxWidth: 16, maxDepth: 12),
        FurnitureType.ottoman =>
          const FurnitureSpec(width: 2.5, height: 1.4, depth: 2.0, color: '#B08D57'),
        FurnitureType.officeChair =>
          const FurnitureSpec(width: 2.2, height: 3.8, depth: 2.2, color: '#37474F'),
        FurnitureType.barStool =>
          const FurnitureSpec(width: 1.5, height: 3.3, depth: 1.5, color: '#A65B3A'),
        FurnitureType.coffeeTable =>
          const FurnitureSpec(width: 4.0, height: 1.4, depth: 2.2, color: '#8D6E4B'),
        FurnitureType.nightstand =>
          const FurnitureSpec(width: 1.7, height: 1.9, depth: 1.4, color: '#8D6E4B'),
        FurnitureType.dresser =>
          const FurnitureSpec(width: 4.5, height: 2.9, depth: 1.6, color: '#8D6E4B'),
        FurnitureType.bookshelf =>
          const FurnitureSpec(width: 3.2, height: 6.5, depth: 1.1, color: '#6D4C41'),
        FurnitureType.bunkBed =>
          const FurnitureSpec(width: 3.6, height: 5.6, depth: 6.8, color: '#A97C50'),
        FurnitureType.babyCrib =>
          const FurnitureSpec(width: 4.4, height: 3.2, depth: 2.4, color: '#C9A77C'),
        FurnitureType.stove =>
          const FurnitureSpec(width: 2.5, height: 3.0, depth: 2.2, color: '#B0B5BA'),
        FurnitureType.kitchenIsland =>
          const FurnitureSpec(width: 6.0, height: 3.0, depth: 3.0, color: '#3F5A57'),
        FurnitureType.floorLamp =>
          const FurnitureSpec(width: 1.5, height: 5.2, depth: 1.5, color: '#8D6E4B'),
        FurnitureType.standingMirror =>
          const FurnitureSpec(width: 2.2, height: 5.8, depth: 1.4, color: '#B8925A'),
        FurnitureType.coatRack =>
          const FurnitureSpec(width: 1.6, height: 5.8, depth: 1.6, color: '#6D4C41'),
        FurnitureType.rug => const FurnitureSpec(
            width: 8.0,
            height: 0.05,
            depth: 5.5,
            color: '#8C4A3C',
            minHeight: 0.05,
            maxWidth: 16,
            maxHeight: 0.15,
            maxDepth: 14,
            isFloorCovering: true,
          ),
        FurnitureType.aquarium =>
          const FurnitureSpec(width: 4.0, height: 4.2, depth: 1.5, color: '#4E3B31'),
        FurnitureType.fireplace =>
          const FurnitureSpec(width: 5.0, height: 4.0, depth: 1.6, color: '#E9E4DA'),
        FurnitureType.poojaMandir =>
          const FurnitureSpec(width: 2.6, height: 5.2, depth: 1.7, color: '#9A6236'),
        FurnitureType.treadmill =>
          const FurnitureSpec(width: 2.7, height: 4.5, depth: 5.8, color: '#ECEFF1'),
        FurnitureType.piano => const FurnitureSpec(
            width: 5.0, height: 5.0, depth: 6.0, color: '#121214', isCatalogOnly: true),
      };

  /// Types offered as standard chips, in declaration order.
  static final List<FurnitureType> placeable =
      List.unmodifiable(FurnitureType.values.where((type) => !type.spec.isCatalogOnly));
}

extension CarBodyStyleSize on CarBodyStyle {
  /// Realistic outer dimensions in feet.
  ({double width, double height, double depth}) get size => switch (this) {
        CarBodyStyle.sedan => (width: 6.0, height: 4.8, depth: 15.0),
        CarBodyStyle.suv => (width: 6.3, height: 5.7, depth: 15.2),
        CarBodyStyle.hatchback => (width: 5.8, height: 4.9, depth: 13.2),
        CarBodyStyle.sports => (width: 6.3, height: 4.1, depth: 14.6),
      };
}
