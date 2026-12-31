using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.EntityFrameworkCore.Migrations.Operations;
using CtrlValue.Infrastructure.Data;
using Xunit;

namespace CtrlValue.Api.Tests.Unit.Migrations;

/// <summary>
/// Checks that the migrations can be applied in order to an empty database.
/// Inspects the operations only, so no database is needed.
/// </summary>
public class MigrationChainTests
{
    [Fact]
    public void Migrations_AppliedToEmptyDatabase_NeverAddAColumnTwice()
    {
        using var db = new AppDbContext(
            new DbContextOptionsBuilder<AppDbContext>().UseNpgsql("Host=unused").Options);
        var assembly = db.GetService<IMigrationsAssembly>();

        var existing   = new HashSet<string>();
        var duplicates = new List<string>();

        foreach (var (id, type) in assembly.Migrations.OrderBy(m => m.Key, StringComparer.Ordinal))
        {
            foreach (var operation in assembly.CreateMigration(type, db.Database.ProviderName!).UpOperations)
            {
                switch (operation)
                {
                    case CreateTableOperation table:
                        foreach (var column in table.Columns) existing.Add($"{table.Name}.{column.Name}");
                        break;
                    case AddColumnOperation add when !existing.Add($"{add.Table}.{add.Name}"):
                        duplicates.Add($"{id}: {add.Table}.{add.Name}");
                        break;
                    case DropColumnOperation drop:
                        existing.Remove($"{drop.Table}.{drop.Name}");
                        break;
                }
            }
        }

        existing.Should().NotBeEmpty();
        duplicates.Should().BeEmpty();
    }
}
