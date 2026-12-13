// `Record<string, unknown>` rather than `{}`: as a generic constraint the
// intent is "some object", whereas `{}` admits any non-nullish value including
// `0` and `""`. Nothing outside this file supplies either type argument today,
// so both always default to `undefined`.
export type ModuleRules = Record<string, unknown>;

// `unknown` is the identity for intersection (`A & unknown` is `A`), which is
// what the false branch needs — these results are intersected into `Module`
// below. `Record<string, never>` would be wrong here: it would forbid
// properties rather than contribute none.
type ModuleWithRules<TRules extends ModuleRules | undefined = undefined> =
  TRules extends ModuleRules ? { rules?: TRules } : unknown;

export type ModuleTranslations = Record<string, unknown>;
type ModuleWithTranslations<
  TTranslations extends ModuleTranslations | undefined = undefined,
> = TTranslations extends ModuleTranslations
  ? { translations?: TTranslations }
  : unknown;

export type Module<
  TModuleName extends string,
  TModule,
  TRules extends ModuleRules | undefined = undefined,
  TTranslations extends ModuleTranslations | undefined = undefined,
> = {
  moduleType: TModuleName;
} & TModule &
  ModuleWithRules<TRules> &
  ModuleWithTranslations<TTranslations>;

export type SubModule<TModule> = {
  name: string;
  position: number;
  module: TModule;
};

export type SubModules<TModule> = Array<SubModule<TModule>>;

export type ModuleParent<
  TModuleName extends string,
  TModule extends Module<TModuleName, Record<string, unknown>>,
> = {
  [key in TModuleName]: TModule;
};

export type OptionalModuleParent<
  TModuleName extends string,
  TModule extends Module<TModuleName, Record<string, unknown>>,
> = {
  [key in TModuleName]?: TModule;
};
