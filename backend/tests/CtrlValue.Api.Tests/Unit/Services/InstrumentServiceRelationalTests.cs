using FluentAssertions;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using CtrlValue.Application.Services;
using CtrlValue.Domain.Entities;
using CtrlValue.Domain.Enums;
using CtrlValue.Infrastructure.Data;
using Xunit;

namespace CtrlValue.Api.Tests.Unit.Services;

/// <summary>
/// Runs <see cref="InstrumentService"/> against a relational provider. The EF in-memory provider
/// used by the other tests evaluates LINQ in .NET, so it hides queries that cannot become SQL.
/// </summary>
public sealed class InstrumentServiceRelationalTests : IDisposable
{
    private readonly SqliteConnection _connection = new("DataSource=:memory:");
    private readonly AppDbContext _db;

    public InstrumentServiceRelationalTests()
    {
        _connection.Open();
        _db = new AppDbContext(new DbContextOptionsBuilder<AppDbContext>().UseSqlite(_connection).Options);
        _db.Database.EnsureCreated();
    }

    public void Dispose()
    {
        _db.Dispose();
        _connection.Dispose();
    }

    [Fact]
    public async Task GetInstrumentsAsync_OnRelationalDatabase_ReturnsLatestAudPriceIgnoringCurrencyCase()
    {
        _db.Instruments.Add(new Instrument
        {
            Id = Guid.NewGuid(), Symbol = "VAS", Name = "Vanguard Australian Shares",
            InstrumentType = InstrumentType.ETF, Currency = "AUD"
        });
        _db.GlobalPriceCache.AddRange(
            new GlobalPriceCache { Id = Guid.NewGuid(), Symbol = "VAS", Currency = "aud", Price = 100m, AsOfDate = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc) },
            new GlobalPriceCache { Id = Guid.NewGuid(), Symbol = "VAS", Currency = "USD", Price = 65m,  AsOfDate = new DateTime(2026, 1, 2, 0, 0, 0, DateTimeKind.Utc) });
        await _db.SaveChangesAsync();

        var result = await new InstrumentService(_db).GetInstrumentsAsync();

        result.Should().ContainSingle(i => i.Symbol == "VAS").Which.LatestPrice.Should().Be(100m);
    }
}
