using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace CtrlValue.Infrastructure.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddInstrumentIsDefault : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // InitialCreate already creates this column on new databases. Databases baselined
            // before the migrations were squashed may lack it, so only add it when missing.
            migrationBuilder.Sql(
                """ALTER TABLE instrument ADD COLUMN IF NOT EXISTS "IsDefault" boolean NOT NULL DEFAULT FALSE;""");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsDefault",
                table: "instrument");
        }
    }
}
