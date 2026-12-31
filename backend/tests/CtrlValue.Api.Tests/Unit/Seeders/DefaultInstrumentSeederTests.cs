using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using CtrlValue.Infrastructure.Data;
using CtrlValue.Infrastructure.Data.Seeders;
using Xunit;

namespace CtrlValue.Api.Tests.Unit.Seeders;

/// <summary>
/// Unit tests for <see cref="DefaultInstrumentSeeder"/>.
/// </summary>
public class DefaultInstrumentSeederTests
{
    [Fact]
    public async Task StartAsync_WhenDatabaseUnreachable_DoesNotThrow()
    {
        // Arrange: a database nobody is listening on (port 1 refuses connections immediately)
        var services = new ServiceCollection();
        services.AddDbContext<AppDbContext>(o =>
            o.UseNpgsql("Host=127.0.0.1;Port=1;Database=none;Username=none;Password=none;Timeout=2"));
        await using var provider = services.BuildServiceProvider();

        var sut = new DefaultInstrumentSeeder(provider, NullLogger<DefaultInstrumentSeeder>.Instance);

        // Act
        var act = () => sut.StartAsync(CancellationToken.None);

        // Assert: a seeding failure must not stop the API host from starting
        await act.Should().NotThrowAsync();
    }
}
