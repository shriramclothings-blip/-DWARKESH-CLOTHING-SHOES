import 'package:flutter_test/flutter_test.dart';
import 'package:dwarkesh_clothing_admin/services/api_client.dart';
import 'package:dwarkesh_clothing_admin/services/update_service.dart';
import 'package:dwarkesh_clothing_admin/theme/brand_theme.dart';

void main() {
  test('URL normalization removes trailing slashes and api suffix', () {
    expect(
      ApiClient.normalizeBaseUrl('https://dwarkesh-clothing-shoes.onrender.com///'),
      'https://dwarkesh-clothing-shoes.onrender.com',
    );
    expect(
      ApiClient.normalizeBaseUrl('https://example.com/api/mobile/'),
      'https://example.com',
    );
  });

  test('Portal URI builder resolves backend portal paths cleanly', () {
    expect(
      ApiClient.buildPortalUri('/shipping/dashboard').toString(),
      'https://dwarkesh-clothing-shoes.onrender.com/api/shipping/dashboard',
    );
  });

  test('Release model parses auto-update JSON payload correctly', () {
    final rel = AppReleaseInfo.fromJson({
      'versionName': '1.0.10',
      'versionCode': 10,
      'releaseNumber': 'DWK-MOB-10',
      'tag': 'mobile-v1.0.10',
      'apkUrl': 'https://github.com/test/app.apk',
      'sha256': 'abc123',
      'fileSizeBytes': 123456,
    });
    expect(rel.versionCode, 10);
    expect(rel.releaseNumber, 'DWK-MOB-10');
  });

  test('INR currency formatting handles Indian grouping and compact L/K format', () {
    expect(BrandTheme.formatInr(425680), '₹4,25,680');
    expect(BrandTheme.formatInr(2480000, compact: true), '₹24.8L');
  });

  test('Role and status labels format into clean human-readable labels', () {
    expect(BrandTheme.roleLabel('super_admin'), 'Super Admin');
    expect(BrandTheme.statusLabel('out_of_stock'), 'Out Of Stock');
  });
}
