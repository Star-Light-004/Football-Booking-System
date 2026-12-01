from django.db import migrations


def sync_postgres_sequences(apps, schema_editor):
    if schema_editor.connection.vendor != 'postgresql':
        return
    with schema_editor.connection.cursor() as cursor:
        for table in ('django_content_type', 'auth_permission', 'django_migrations'):
            cursor.execute(
                f"SELECT setval(pg_get_serial_sequence('{table}', 'id'), COALESCE((SELECT MAX(id) FROM {table}), 1), true);"
            )


class Migration(migrations.Migration):

    dependencies = [
        ('users', '0006_passwordotp'),
    ]

    operations = [
        migrations.RunPython(sync_postgres_sequences, migrations.RunPython.noop),
    ]
