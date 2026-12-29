# Arabic and multilingual text

## Storing

- SQL Server: `nvarchar(n)` and `N'…'` literals. `varchar` outside a UTF-8 or Arabic collation replaces Arabic letters with `?`, and nothing brings them back. A literal without `N` does the same on the way to an `nvarchar` column.
- PostgreSQL: a UTF-8 database (`SHOW server_encoding`) and `text`. `varchar(n)` counts characters, not bytes.
- MySQL: `utf8mb4` everywhere. The old `utf8` alias holds three bytes for each character, so emoji fail.
- `nvarchar(n)` counts UTF-16 pairs, so an emoji uses two. Limits in the interface count something else again. Validate on the server and return a clear error.
- Convert to NFC on input. Never store presentation forms (U+FB50 to U+FEFF) copied from PDF files: NFKC turns them into ordinary letters.

## Searching: collation alone is not enough

People type أحمد, احمد, and إحمد for the same name, and مكتبة or مكتبه. Tested with the Unicode root collation at its loosest level (ICU, 2026):

| Difference | Treated as equal |
| --- | --- |
| Tashkeel, tatweel, Arabic digits ٣ and 3 | yes |
| أ and ا, آ and ا | **no** |
| ة and ه, ى and ي | **no** |
| Farsi ی and Arabic ي | **no** |

MySQL's `utf8mb4_general_ci` and `utf8mb4_unicode_ci` also keep أ and ا apart; folding them is an [open request](https://bugs.mysql.com/bug.php?id=118222) from 2025. SQL Server's Windows collations have their own rules, which we did not test. Ask your server:

```sql
SELECT CASE WHEN N'أحمد' COLLATE Arabic_100_CI_AI = N'احمد' COLLATE Arabic_100_CI_AI THEN 'equal' ELSE 'different' END;
```

So keep what the user typed for display, and add a second column for searching, filled by one function:

```csharp
public static partial class ArabicSearch
{
    // Display text is never replaced by this value.
    public static string Normalize(string text)
    {
        var s = text.Normalize(NormalizationForm.FormKC).ToLowerInvariant();
        s = Marks().Replace(s, "");
        var sb = new StringBuilder(s.Length);
        foreach (var c in s)
            sb.Append(c switch
            {
                'أ' or 'إ' or 'آ' or 'ٱ' => 'ا',
                'ى' or 'ی' => 'ي',
                'ة' => 'ه',
                'ؤ' => 'و',
                'ئ' => 'ي',
                'ک' => 'ك',
                >= '٠' and <= '٩' => (char)(c - '٠' + '0'),
                >= '۰' and <= '۹' => (char)(c - '۰' + '0'),
                _ => c,
            });
        return Spaces().Replace(sb.ToString(), " ").Trim();
    }

    [GeneratedRegex(@"[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200B-\u200F\u202A-\u202E\u2066-\u2069]")]
    private static partial Regex Marks();

    [GeneratedRegex(@"\s+")]
    private static partial Regex Spaces();
}
```

- Folding ة to ه and ى to ي finds more and sometimes confuses two words (على and علي). It is right for a search box and wrong for a unique key: decide separately for each.
- The same function runs on save, on the search term and in the backfill. Changing it means recomputing every row, so store its version or plan the job.
- Fill it in one place (a `SaveChanges` interceptor or the entity's setter). Bulk updates and imports bypass both, so they must call the function too.

## Finding text inside text

| Need | SQL Server | PostgreSQL |
| --- | --- | --- |
| Starts with | index on the normalised column, `LIKE N'term%'` | index with `text_pattern_ops`, or C collation |
| Contains | full-text index, or accept a scan inside one tenant | [`pg_trgm`](https://www.postgresql.org/docs/current/pgtrgm.html) GIN index |
| Words, ranking | full-text search | `tsvector`, with an `arabic` configuration |

A scan of one shop's 300 products needs no search engine. Test words with ال, و and attached prepositions before promising "smart" Arabic search. Terms of one or two letters give trigram indexes little to work with.

Escape `%`, `_` and `[` in what the user typed. `EF.Functions.Like` does not escape; `Contains` and `StartsWith` do.

## Sorting and uniqueness

- Sort with a collation chosen for the reader's language: `ORDER BY NameAr COLLATE Arabic_100_CI_AS`, or `COLLATE "ar-x-icu"` in PostgreSQL. An index helps only if it has the same collation.
- Uniqueness follows the column's collation. Case-insensitive on SQL Server by default, case-sensitive in PostgreSQL. Decide whether `Ali@example.com` and `ali@example.com` are one account, and store the normalised form under a UNIQUE index.
- PostgreSQL: an operating system or ICU upgrade can change the sort order and [leave indexes wrong](https://www.postgresql.org/docs/current/sql-altercollation.html). Rebuild the affected indexes, then `REFRESH VERSION`.
