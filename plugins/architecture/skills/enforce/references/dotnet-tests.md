# Architecture tests in .NET

Every statement marked "tested" was run in December 2026 with ArchUnitNET 0.13.5 and NetArchTest.Rules 1.3.2.

## Which library

| Library | Licence | Notes |
| --- | --- | --- |
| [ArchUnitNET](https://archunitnet.readthedocs.io/en/stable/guide/) (`TngTech.ArchUnitNET`, plus `.xUnitV3`, `.xUnit`, `.NUnit`, `.MSTestV2`) | Apache-2.0 | Cycle checks between slices; fails when a rule selects no type |
| [NetArchTest.eNhancedEdition](https://github.com/NeVeSpl/NetArchTest.eNhancedEdition) | MIT | A maintained variant of the next one |
| [NetArchTest.Rules](https://github.com/BenMorris/NetArchTest) 1.3.2 | see repository | Last package from May 2021; many tutorials still use it |

## The trap: a green test that checks nothing (AR-21)

A renamed namespace or a typing mistake makes the selection empty. Tested:

| Rule | Selection is empty | Result |
| --- | --- | --- |
| NetArchTest `Types.InAssembly(a).That().ResideInNamespace("Nope").ShouldNot()…` | the subject | **passes** |
| ArchUnitNET `Types().That().ResideInNamespace("Nope").Should()…` | the subject | fails |
| ArchUnitNET `….NotDependOnAny(Types().That().ResideInNamespace("Nope"))` | the forbidden target | **passes** |
| ArchUnitNET `Slices().Matching("Nope.(*)")…BeFreeOfCycles()` | the slices | **passes** |

So check the selections themselves, and anchor names to real types:

```csharp
using ArchUnitNET.Domain;
using ArchUnitNET.Fluent;
using ArchUnitNET.Loader;
using ArchUnitNET.xUnitV3;
using static ArchUnitNET.Fluent.ArchRuleDefinition;
using static ArchUnitNET.Fluent.Slices.SliceRuleDefinition;

public class ArchitectureTests
{
    // Loading is slow: once for all tests.
    private static readonly Architecture App = new ArchLoader()
        .LoadAssemblies(typeof(Shop.Ordering.OrderingModule).Assembly, typeof(Shop.Catalogue.CatalogueModule).Assembly)
        .Build();

    private const string Ordering = "Shop.Ordering", CatalogueData = "Shop.Catalogue.Data";

    [Theory]
    [InlineData(Ordering)]
    [InlineData(CatalogueData)]
    public void Every_namespace_used_in_a_rule_has_types(string ns) =>
        Assert.Contains(App.Types, t => t.Namespace.FullName.StartsWith(ns, StringComparison.Ordinal));

    [Fact]
    public void Ordering_does_not_touch_catalogue_data() =>
        Types().That().ResideInNamespaceMatching($"^{Ordering}").Should()
            .NotDependOnAny(Types().That().ResideInNamespaceMatching($"^{CatalogueData}"))
            .Because("only Catalogue writes and reads its tables")
            .Check(App);

    [Fact]
    public void Features_have_no_cycles() =>
        Slices().Matching("Shop.Ordering.Features.(*)").Should().BeFreeOfCycles().Check(App);
}
```

`ResideInNamespace("Shop.Ordering")` means exactly that namespace; for sub-namespaces use the matching form with a pattern.

## What compiled code hides (AR-24)

The library reads assemblies. Constants are copied into the caller at compile time, so `Order.Max` used from Billing leaves no trace. Tested: the rule passes although the source depends on it. `nameof` behaves the same way. `depmap.mjs` reads the source and sees both. The project recommends running these tests in the Debug configuration, because the optimiser may change what is there.

## A rule worth copying: contracts stay clean (AR-11)

```csharp
[Fact]
public void Contracts_do_not_expose_the_inside() =>
    Types().That().ResideInNamespaceMatching(@"^Shop\.\w+\.Contracts").Should()
        .NotDependOnAny(Types().That().ResideInNamespaceMatching(@"^Shop\.\w+\.(Data|Domain|Features)"))
        .Check(App);
```

Check assembly names, not only namespaces: a class can be put into any namespace, but its assembly is decided by the project file.

## Without a library

For "project A must not reference B", read `Assembly.GetReferencedAssemblies()`: a few lines, no package. Limit: the compiler leaves out references that no code uses, which here is what you want.
