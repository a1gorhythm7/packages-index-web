import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getHierarchy, getEntities } from '../api';
import { useI18n } from '../i18n';
import { ArrowLeft, Package as PackageIcon, Server } from 'lucide-react';

export default function PackageDetail() {
  const { category, name } = useParams<{ category: string; name: string }>();
  const { t } = useI18n();
  const navigate = useNavigate();
  const handleBack = () => {
    try {
      if (window.history.length > 1) navigate(-1);
      else navigate('/');
    } catch (e) {
      navigate('/');
    }
  };
  const [pkg, setPkg] = useState<any>(null);
  const [hierarchy, setHierarchy] = useState<Record<string, string[]>>({});
  const [allEntities, setAllEntities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // We don't have version in the URL, but the package API returns lists. 
  // Let's use getPackages to find it by category and name.
  // We can just fetch all and find it, or use the query.
  // Actually our backend getPackages allows `?category=...&package=...`

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      try {
        const [hier, ents] = await Promise.all([
          getHierarchy(),
          getEntities()
        ]);
        setHierarchy(hier);
        setAllEntities(ents);
        
        // Fetch the package details
        const url = `/packages?category=${category}&package=${name}`;
        const res = await fetch(`http://localhost:8000/api${url}`);
        const data = await res.json();
        if (data && data.length > 0) {
          setPkg(data[0]);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    if (category && name) fetchAll();
  }, [category, name]);

  if (loading) {
    return <div className="p-8 text-center text-zinc-500">{t('loading')}</div>;
  }

  if (!pkg) {
    return <div className="p-8 text-center text-red-500">{t('notFound')}</div>;
  }

  const pkgRef = `package:${category}/${name}`;
  
  // Find image combos that include this package
  const imageCombos = Object.keys(hierarchy).filter((key) => 
    key.startsWith('image-combo:') && hierarchy[key].includes(pkgRef)
  );

  // Find variants for those image combos
  const variants = new Set<string>();
  // image-combo has `related=["device-variant:v"]`, so hierarchy["device-variant:v"] includes "image-combo:c"
  // So to find variants for an image-combo, we look for variants that have the image-combo in their array
  const allVariants = Object.keys(hierarchy).filter((key) => key.startsWith('device-variant:'));
  
  imageCombos.forEach((ic) => {
    allVariants.forEach((v) => {
      if (hierarchy[v].includes(ic)) {
        variants.add(v);
      }
    });
  });

  // Find devices for those variants
  const supportedDeviceRefs = new Set<string>();
  variants.forEach((v) => {
    hierarchy[v]?.forEach((ref) => {
      if (ref.startsWith('device:')) {
        supportedDeviceRefs.add(ref);
      }
    });
  });

  const supportedDevices = allEntities.filter((e) => 
    e.type === 'device' && supportedDeviceRefs.has(`device:${e.id}`)
  );

  return (
    <div className="flex min-h-screen flex-col text-[var(--text)]">
      <header className="pi-navbar sticky top-0 z-20">
        <div className="mx-auto flex max-w-[90rem] items-center gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <button type="button" onClick={handleBack} className="pi-button-secondary px-4 py-2 text-sm" aria-label={t('back')}>
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">{t('backToHome')}</span>
          </button>
          <div className="h-6 w-px bg-[var(--divider)]"></div>
          <div className="flex items-center gap-2 text-xl font-semibold">
            <PackageIcon className="h-5 w-5 text-[var(--ifm-color-primary)]" />
            {pkg.package}
          </div>
        </div>
      </header>
      
      <main className="mx-auto w-full max-w-[90rem] flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          <div className="md:col-span-1 space-y-6">
            <section className="pi-surface rounded-[1.5rem] p-6">
              <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-[var(--subtle)]">{t('details')}</h2>
              <dl className="space-y-4 text-sm">
                <div>
                  <dt className="text-[var(--subtle)]">{t('categoryLabel')}</dt>
                  <dd className="mt-1 font-mono font-medium">
                    <span className="pi-chip px-2 py-1 text-xs font-medium">
                      {pkg.category}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--subtle)]">{t('version')}</dt>
                  <dd className="mt-1 font-mono font-medium">{pkg.version}</dd>
                </div>
                <div>
                  <dt className="text-[var(--subtle)]">{t('descriptionLabel')}</dt>
                  <dd className="mt-1 leading-relaxed text-[var(--light)]">
                    {pkg.desc || t('noDescription')}
                  </dd>
                </div>
              </dl>
            </section>
          </div>
          
          <div className="md:col-span-2 space-y-6">
            <section>
              <h2 className="mb-4 flex items-center gap-2 text-xl font-semibold">
                <Server className="h-5 w-5 text-[var(--subtle)]" />
                {t('supportedDevices')}
                <span className="rounded-full bg-[var(--tintColor)] px-2 py-0.5 text-xs text-[var(--subtle)]">
                  {supportedDevices.length}
                </span>
              </h2>
              
              {supportedDevices.length > 0 ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {supportedDevices.map(device => (
                    <Link to={`/device/${device.id}`} key={device.id} className="block">
                      <article className="pi-card h-full p-4">
                        <div className="mb-1 flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-semibold text-[var(--ifm-color-primary)]">{device.display_name}</h3>
                            <p className="mt-1 text-[10px] font-mono text-[var(--subtle)]">{device.id}</p>
                          </div>
                        </div>
                      </article>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="rounded-[1.5rem] border border-dashed border-[var(--divider)] bg-white p-8 text-center text-sm text-[var(--subtle)] shadow-sm">
                  {t('noDevices')}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}