import { useEffect, useMemo, useState } from 'react';
import { getEntities, getPackages, getHierarchy } from '../api';
import { Link } from 'react-router-dom';
import { Search, Package, Server, Cpu, Layers, Tag, Languages, X, Filter } from 'lucide-react';
import { useI18n } from '../i18n';

type Entity = {
  type: string;
  id: string;
  display_name: string;
  related?: string[];
};

type PackageItem = {
  category: string;
  package: string;
  version: string;
  desc?: string;
};

export default function Explorer() {
  const { locale, setLocale, t } = useI18n();
  const [entities, setEntities] = useState<Entity[]>([]);
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [hierarchy, setHierarchy] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'devices' | 'packages'>('devices');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArchs, setSelectedArchs] = useState<Set<string>>(new Set());
  const [selectedCpus, setSelectedCpus] = useState<Set<string>>(new Set());
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      try {
        const [ents, pkgs, hier] = await Promise.all([getEntities(), getPackages(), getHierarchy()]);
        setEntities(ents);
        setPackages(pkgs);
        setHierarchy(hier);
      } catch (error) {
        console.error('Failed to load data', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, []);

  const archs = useMemo(() => entities.filter((entity) => entity.type === 'arch'), [entities]);
  const cpus = useMemo(() => entities.filter((entity) => entity.type === 'cpu'), [entities]);
  const devices = useMemo(() => entities.filter((entity) => entity.type === 'device'), [entities]);
  const categories = useMemo(() => Array.from(new Set(packages.map((pkg) => pkg.category))).sort(), [packages]);

  const toggleFilter = (set: Set<string>, value: string, setter: (next: Set<string>) => void) => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    setter(next);
  };

  const getDescendants = (startNodes: string[]) => {
    const visited = new Set<string>();
    const queue = [...startNodes];

    while (queue.length > 0) {
      const node = queue.shift()!;
      if (visited.has(node)) continue;
      visited.add(node);
      for (const child of hierarchy[node] || []) {
        queue.push(child);
      }
    }

    return visited;
  };

  const filteredDevices = useMemo(() => {
    let validDeviceIds: Set<string> | null = null;

    if (selectedArchs.size > 0 || selectedCpus.size > 0) {
      const archDescendants = selectedArchs.size > 0
        ? getDescendants(Array.from(selectedArchs).map((arch) => `arch:${arch}`))
        : null;
      const cpuDescendants = selectedCpus.size > 0
        ? getDescendants(Array.from(selectedCpus).map((cpu) => `cpu:${cpu}`))
        : null;

      validDeviceIds = new Set(devices.map((device) => `device:${device.id}`));

      if (archDescendants) {
        validDeviceIds = new Set([...validDeviceIds].filter((id) => archDescendants.has(id)));
      }
      if (cpuDescendants) {
        validDeviceIds = new Set([...validDeviceIds].filter((id) => cpuDescendants.has(id)));
      }
    }

    return devices.filter((device) => {
      if (validDeviceIds && !validDeviceIds.has(`device:${device.id}`)) return false;
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      const haystack = [device.display_name, device.id, ...(device.related || [])].join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }, [devices, selectedArchs, selectedCpus, searchQuery, hierarchy]);

  const filteredPackages = useMemo(() => {
    return packages.filter((pkg) => {
      if (selectedCategories.size > 0 && !selectedCategories.has(pkg.category)) return false;
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return [pkg.package, pkg.category, pkg.version, pkg.desc || ''].join(' ').toLowerCase().includes(q);
    });
  }, [packages, selectedCategories, searchQuery]);

  const activeFiltersCount = activeTab === 'devices'
    ? selectedArchs.size + selectedCpus.size
    : selectedCategories.size;

  const searchPlaceholder = activeTab === 'devices' ? t('searchPlaceholderDevices') : t('searchPlaceholderPackages');
  const showingCount = activeTab === 'devices' ? filteredDevices.length : filteredPackages.length;
  const listLabel = activeTab === 'devices' ? t('listByDevice') : t('listByPackages');
  const activeDescription = activeTab === 'devices' ? t('deviceListDescription') : t('packageListDescription');

  return (
    <div className="flex h-full flex-col text-[var(--text)]">
      <header className="pi-navbar sticky top-0 z-20">
        <div className="mx-auto flex max-w-[90rem] flex-col gap-2 px-4 pt-3 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="space-y-0.5">
              <div className="flex items-center justify-between md:justify-start gap-2">
                <div className="flex items-center gap-2 text-xl font-semibold">
                  <Package className="h-5 w-5 text-[var(--ifm-color-primary)]" />
                  {t('appTitle')}
                </div>
                <button
                  type="button"
                  onClick={() => setLocale(locale === 'zh-CN' ? 'en-US' : 'zh-CN')}
                  className="md:hidden pi-button-secondary inline-flex shrink-0 px-3 py-1.5 text-xs font-medium"
                  aria-label={t('language')}
                >
                  <Languages className="h-3.5 w-3.5" />
                  {locale === 'zh-CN' ? t('english') : t('chinese')}
                </button>
              </div>
              {t('appSubtitle') && <p className="max-w-2xl text-sm text-[var(--subtle)]">{t('appSubtitle')}</p>}
            </div>

            <div className="flex items-center gap-2 sm:min-w-[22rem]">
              <label className="relative min-w-0 flex-1">
                <span className="sr-only">{searchPlaceholder}</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--subtle)]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full rounded-full border border-[var(--divider)] bg-white py-2 pl-9 pr-3 text-sm outline-none transition focus:border-[var(--ifm-color-primary)] focus:ring-2 focus:ring-[var(--ifm-color-primary)]/15"
                />
              </label>

              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="md:hidden inline-flex shrink-0 items-center justify-center rounded-full border border-[var(--divider)] bg-white p-2 text-[var(--subtle)] shadow-sm"
                aria-label={t('activeFilters')}
              >
                <Filter className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setLocale(locale === 'zh-CN' ? 'en-US' : 'zh-CN')}
                className="hidden md:inline-flex pi-button-secondary shrink-0 px-4 py-2 text-sm font-medium"
                aria-label={t('language')}
              >
                <Languages className="h-4 w-4" />
                {locale === 'zh-CN' ? t('english') : t('chinese')}
              </button>
            </div>
          </div>

          <nav className="flex items-center gap-6 text-sm -mb-[1px]" aria-label={t('listByDevice')}>
            <button
              type="button"
              onClick={() => setActiveTab('devices')}
              className={`-mb-px border-b-2 px-1 py-2 font-medium transition ${activeTab === 'devices' ? 'border-[var(--ifm-color-primary)] text-[var(--text)]' : 'border-transparent text-[var(--subtle)] hover:text-[var(--text)]'}`}
            >
              {t('listByDevice')} <span className="ml-1 rounded-full bg-[var(--tintColor)] px-2 py-0.5 text-xs text-[var(--subtle)]">{devices.length}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('packages')}
              className={`-mb-px border-b-2 px-1 py-2 font-medium transition ${activeTab === 'packages' ? 'border-[var(--ifm-color-primary)] text-[var(--text)]' : 'border-transparent text-[var(--subtle)] hover:text-[var(--text)]'}`}
            >
              {t('listByPackages')} <span className="ml-1 rounded-full bg-[var(--tintColor)] px-2 py-0.5 text-xs text-[var(--subtle)]">{packages.length}</span>
            </button>
          </nav>

          {activeDescription && <p className="max-w-3xl text-sm leading-normal text-[var(--subtle)]">{activeDescription}</p>}
        </div>
      </header>

      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileFiltersOpen(false)} />
          <aside className="absolute right-0 top-0 h-full w-80 bg-white p-4 shadow-lg pi-surface">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-[var(--text)]">{t('activeFilters')}</h3>
              <button onClick={() => setMobileFiltersOpen(false)} aria-label={t('clearFilters')} className="text-[var(--subtle)]">✕</button>
            </div>
            {/* mobile filters content start */}
            {activeTab === 'devices' ? (
              <div className="space-y-6">
                <section>
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                    <Layers className="h-4 w-4 text-[var(--subtle)]" /> {t('architectures')}
                  </h2>
                  <div className="space-y-2">
                    {archs.map((arch) => (
                      <label key={arch.id} className="flex cursor-pointer items-center gap-2 text-sm text-[var(--light)] transition hover:text-[var(--ifm-color-primary)]">
                        <input type="checkbox" checked={selectedArchs.has(arch.id)} onChange={() => toggleFilter(selectedArchs, arch.id, setSelectedArchs)} className="rounded border-[var(--divider)] text-[var(--ifm-color-primary)] focus:ring-[var(--ifm-color-primary)]" />
                        <span className="truncate" title={arch.display_name}>{arch.display_name}</span>
                      </label>
                    ))}
                  </div>
                </section>

                <section>
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                    <Cpu className="h-4 w-4 text-[var(--subtle)]" /> {t('cpus')}
                  </h2>
                  <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                    {cpus.map((cpu) => (
                      <label key={cpu.id} className="flex cursor-pointer items-center gap-2 text-sm text-[var(--light)] transition hover:text-[var(--ifm-color-primary)]">
                        <input type="checkbox" checked={selectedCpus.has(cpu.id)} onChange={() => toggleFilter(selectedCpus, cpu.id, setSelectedCpus)} className="rounded border-[var(--divider)] text-[var(--ifm-color-primary)] focus:ring-[var(--ifm-color-primary)]" />
                        <span className="truncate" title={cpu.display_name}>{cpu.display_name}</span>
                      </label>
                    ))}
                  </div>
                </section>
              </div>
            ) : (
              <section>
                <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                  <Tag className="h-4 w-4 text-[var(--subtle)]" /> {t('categories')}
                </h2>
                <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
                  {categories.map((category) => (
                    <label key={category} className="flex cursor-pointer items-center gap-2 text-sm text-[var(--light)] transition hover:text-[var(--ifm-color-primary)]">
                      <input type="checkbox" checked={selectedCategories.has(category)} onChange={() => toggleFilter(selectedCategories, category, setSelectedCategories)} className="rounded border-[var(--divider)] text-[var(--ifm-color-primary)] focus:ring-[var(--ifm-color-primary)]" />
                      <span className="truncate">{category}</span>
                    </label>
                  ))}
                </div>
              </section>
            )}
            {/* mobile filters content end */}
          </aside>
        </div>
      )}

      <div className="mx-auto flex w-full max-w-[90rem] flex-1 overflow-hidden px-4 pt-3 pb-5 sm:px-6 lg:px-8">
        <aside className="hidden w-72 shrink-0 overflow-y-auto pr-6 md:block">
          <div className="pi-surface rounded-[1.5rem] p-4">
            <div className="mb-4">
              <p className="text-sm font-semibold text-[var(--text)]">{t('activeFilters')}</p>
              <p className="mt-1 text-xs text-[var(--subtle)]">{t('filterHelp')}</p>
            </div>

            {activeTab === 'devices' ? (
              <div className="space-y-6">
                <section>
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                    <Layers className="h-4 w-4 text-[var(--subtle)]" /> {t('architectures')}
                  </h2>
                  <div className="space-y-2">
                    {archs.map((arch) => (
                      <label key={arch.id} className="flex cursor-pointer items-center gap-2 text-sm text-[var(--light)] transition hover:text-[var(--ifm-color-primary)]">
                        <input
                          type="checkbox"
                          checked={selectedArchs.has(arch.id)}
                          onChange={() => toggleFilter(selectedArchs, arch.id, setSelectedArchs)}
                          className="rounded border-[var(--divider)] text-[var(--ifm-color-primary)] focus:ring-[var(--ifm-color-primary)]"
                        />
                        <span className="truncate" title={arch.display_name}>{arch.display_name}</span>
                      </label>
                    ))}
                  </div>
                </section>

                <section>
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                    <Cpu className="h-4 w-4 text-[var(--subtle)]" /> {t('cpus')}
                  </h2>
                  <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
                    {cpus.map((cpu) => (
                      <label key={cpu.id} className="flex cursor-pointer items-center gap-2 text-sm text-[var(--light)] transition hover:text-[var(--ifm-color-primary)]">
                        <input
                          type="checkbox"
                          checked={selectedCpus.has(cpu.id)}
                          onChange={() => toggleFilter(selectedCpus, cpu.id, setSelectedCpus)}
                          className="rounded border-[var(--divider)] text-[var(--ifm-color-primary)] focus:ring-[var(--ifm-color-primary)]"
                        />
                        <span className="truncate" title={cpu.display_name}>{cpu.display_name}</span>
                      </label>
                    ))}
                  </div>
                </section>
              </div>
            ) : (
              <section>
                <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                  <Tag className="h-4 w-4 text-[var(--subtle)]" /> {t('categories')}
                </h2>
                <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
                  {categories.map((category) => (
                    <label key={category} className="flex cursor-pointer items-center gap-2 text-sm text-[var(--light)] transition hover:text-[var(--ifm-color-primary)]">
                      <input
                        type="checkbox"
                        checked={selectedCategories.has(category)}
                        onChange={() => toggleFilter(selectedCategories, category, setSelectedCategories)}
                        className="rounded border-[var(--divider)] text-[var(--ifm-color-primary)] focus:ring-[var(--ifm-color-primary)]"
                      />
                      <span className="truncate">{category}</span>
                    </label>
                  ))}
                </div>
              </section>
            )}
          </div>
        </aside>

        <main className="flex-1 overflow-y-auto md:pl-0">
          <div className="mb-4 flex items-center justify-between gap-4 text-sm text-[var(--subtle)]">
            <div>
              <span className="font-medium text-[var(--text)]">{listLabel}</span>
              <span className="mx-2">·</span>
              <span>{t('results')}: {showingCount}</span>
            </div>
            {activeFiltersCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedArchs(new Set());
                  setSelectedCpus(new Set());
                  setSelectedCategories(new Set());
                }}
                className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[var(--subtle)] transition hover:bg-[var(--tintColor)] hover:text-[var(--text)]"
              >
                <X className="h-4 w-4" /> {t('clearFilters')}
              </button>
            )}
          </div>

          {loading ? (
            <div className="flex min-h-[40vh] items-center justify-center text-sm text-[var(--subtle)]">{t('loading')}</div>
          ) : activeTab === 'devices' ? (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredDevices.map((device) => {
                const relatedVariants = (hierarchy[`device:${device.id}`] || [])
                  .filter((ref) => ref.startsWith('device-variant:'))
                  .map((ref) => ref.split(':')[1]);

                return (
                  <Link to={`/device/${device.id}`} key={device.id} className="block">
                      <article className="pi-card h-full p-4">
                      <div className="mb-2 flex items-start justify-between gap-3">
                        <div>
                            <h3 className="text-lg font-semibold text-[var(--ifm-color-primary)]">{device.display_name}</h3>
                            <p className="mt-1 text-xs font-mono text-[var(--subtle)]">{device.id}</p>
                        </div>
                          <span className="pi-chip px-2 py-1 text-[11px] font-medium">{t('deviceType')}</span>
                      </div>
                      {relatedVariants.length > 0 && (
                          <div className="text-sm text-[var(--light)]">
                            <span className="font-medium">{t('variants')}:</span>{' '}
                            {relatedVariants.join(', ')}
                          </div>
                        )}
                    </article>
                  </Link>
                );
              })}

              {filteredDevices.length === 0 && (
                <div className="col-span-full flex min-h-[40vh] flex-col items-center justify-center gap-2 rounded-[1.5rem] border border-dashed border-[var(--divider)] bg-white text-center shadow-sm">
                  <Server className="h-10 w-10 text-[var(--home-ruyi-blue)]" />
                  <div className="text-lg font-medium">{t('noDevices')}</div>
                  <div className="max-w-md text-sm text-[var(--subtle)]">{t('adjustFilters')}</div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPackages.map((pkg) => (
                <Link to={`/package/${pkg.category}/${pkg.package}`} key={`${pkg.category}-${pkg.package}-${pkg.version}`} className="block">
                  <article className="pi-card p-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-semibold text-[var(--ifm-color-primary)]">{pkg.package}</h3>
                          <span className="rounded-md bg-[var(--tintColor)] px-2 py-0.5 text-xs font-mono text-[var(--subtle)]">{pkg.version}</span>
                        </div>
                        <p className="mt-2 text-sm text-[var(--light)]">{pkg.desc || t('noDescription')}</p>
                      </div>
                      <span className="pi-chip px-3 py-1 text-xs font-medium">
                        {pkg.category}
                      </span>
                    </div>
                  </article>
                </Link>
              ))}

              {filteredPackages.length === 0 && (
                <div className="flex min-h-[40vh] flex-col items-center justify-center gap-2 rounded-[1.5rem] border border-dashed border-[var(--divider)] bg-white text-center shadow-sm">
                  <Package className="h-10 w-10 text-[var(--home-ruyi-blue)]" />
                  <div className="text-lg font-medium">{t('noPackages')}</div>
                  <div className="max-w-md text-sm text-[var(--subtle)]">{t('adjustFilters')}</div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
