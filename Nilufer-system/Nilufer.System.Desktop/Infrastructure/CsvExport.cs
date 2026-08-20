using System.Text;

namespace Nilufer.System.Desktop.Infrastructure;

internal static class CsvExport
{
    public static void FromGrid(DataGridView grid, string path)
    {
        var builder = new StringBuilder();
        var headers = grid.Columns.Cast<DataGridViewColumn>()
            .Where(column => column.Visible)
            .Select(column => Quote(column.HeaderText));
        builder.AppendLine(string.Join(",", headers));

        foreach (DataGridViewRow row in grid.Rows)
        {
            if (row.IsNewRow)
            {
                continue;
            }

            var cells = row.Cells.Cast<DataGridViewCell>()
                .Where((_, index) => grid.Columns[index].Visible)
                .Select(cell => Quote(Convert.ToString(cell.Value) ?? string.Empty));
            builder.AppendLine(string.Join(",", cells));
        }

        File.WriteAllText(path, builder.ToString(), Encoding.UTF8);
    }

    public static void FromLines(IEnumerable<string> lines, string path)
    {
        File.WriteAllLines(path, lines, Encoding.UTF8);
    }

    private static string Quote(string value)
    {
        return $"\"{value.Replace("\"", "\"\"")}\"";
    }
}
