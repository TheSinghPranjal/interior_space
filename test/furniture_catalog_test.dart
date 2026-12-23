import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:interior_space/models/enums.dart';
import 'package:interior_space/models/furniture_item.dart';
import 'package:interior_space/models/furniture_spec.dart';
import 'package:interior_space/models/premium_catalog_item.dart';
import 'package:interior_space/models/room_design.dart';
import 'package:interior_space/widgets/editors/premium_catalog_panel.dart';

void main() {
  FurnitureItem addFromCatalog(PremiumCatalogId id) =>
      FurnitureItem.fromPremiumCatalog(id.definition, 'item');

  group('3D models', () {
    final viewer = File('assets/three/viewer.html').readAsStringSync();
    bool hasModel(String id) => viewer.contains("registry.register('$id'");

    test('every furniture type has one in the bundled viewer', () {
      final missing = FurnitureType.values.where((t) => !hasModel(t.name));
      expect(missing, isEmpty, reason: 'Run scripts/bundle_viewer.sh');
    });

    test('bundled viewer is up to date with its sources', () {
      final sources = Directory('assets/three/furniture')
          .listSync(recursive: true)
          .whereType<File>()
          .where((f) => f.path.endsWith('.js'));
      expect(sources, isNotEmpty);
      for (final source in sources) {
        expect(viewer.contains(source.readAsStringSync()), isTrue,
            reason: '${source.path} changed: run scripts/bundle_viewer.sh');
      }
    });
  });

  group('furniture specs', () {
    test('defaults fit the editor limits', () {
      for (final type in FurnitureType.values) {
        final spec = type.spec;
        expect(spec.width, inInclusiveRange(1, spec.maxWidth), reason: type.name);
        expect(spec.depth, inInclusiveRange(1, spec.maxDepth), reason: type.name);
        expect(spec.height, inInclusiveRange(spec.minHeight, spec.maxHeight),
            reason: type.name);
      }
    });

    test('every type survives a JSON round trip', () {
      for (final type in FurnitureType.values) {
        final item = FurnitureItem.defaultForType(type, 'item');
        expect(FurnitureItem.fromJson(item.toJson()).toJson(), item.toJson());
      }
    });

    test('rugs are drawn below other furniture', () {
      final chair = FurnitureItem.defaultForType(FurnitureType.chair, 'chair');
      final rug = FurnitureItem.defaultForType(FurnitureType.rug, 'rug');
      final room = RoomDesign(id: 'room', furniture: [chair, rug]);
      expect(room.furnitureInDrawOrder.map((f) => f.id), ['rug', 'chair']);
    });
  });

  group('premium catalog', () {
    test('has a definition and a preview for every id', () {
      for (final id in PremiumCatalogId.values) {
        expect(File(id.definition.previewAsset).existsSync(), isTrue,
            reason: '${id.name}: run scripts/render_previews.js');
      }
    });

    test('car entries match the size of their body style', () {
      for (final style in CarBodyStyle.values) {
        final car = premiumCatalogForCar(style);
        expect((width: car.width, height: car.height, depth: car.depth), style.size);
      }
    });

    test('changing the car body style updates size and name, not colour', () {
      final sedan = addFromCatalog(PremiumCatalogId.sedanCar);
      final suv = sedan.withCarBodyStyle(CarBodyStyle.suv);
      expect(suv.carBodyStyle, CarBodyStyle.suv);
      expect(suv.height, CarBodyStyle.suv.size.height);
      expect(suv.color, sedan.color);
      expect(FurnitureItem.displayLabel([suv], suv), 'SUV Car');
    });

    testWidgets('panel shows previews and adds the tapped item', (tester) async {
      tester.view.physicalSize = const Size(1600, 2400);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.reset);
      PremiumCatalogDefinition? added;
      await tester.pumpWidget(MaterialApp(
        home: PremiumCatalogPanel(onClose: () {}, onAdd: (item) => added = item),
      ));
      expect(find.byType(Image), findsNWidgets(premiumFurnitureCatalog.length));
      await tester.tap(find.widgetWithText(FilledButton, 'Add').first);
      expect(added, premiumFurnitureCatalog.first);
    });
  });
}
