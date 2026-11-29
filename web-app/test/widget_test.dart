// Smoke test: aplikasi termuat tanpa crash.
import 'package:flutter_test/flutter_test.dart';

import 'package:rumah_lam_web/main.dart';

void main() {
  testWidgets('Aplikasi Rumah Lam termuat', (WidgetTester tester) async {
    await tester.pumpWidget(const RumahLamApp());
    expect(find.text('Rumah Lam · Al-Fatihah (S001)'), findsOneWidget);
  });
}
