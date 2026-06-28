with open("frontend/src/components/Explorer.tsx", "r") as f:
    content = f.read()

content = content.replace("t('appTitle\)", "t('appTitle')")
content = content.replace("t('language\)", "t('language')")
content = content.replace("locale === 'zh-CN' ? t('english\) : t('chinese\)", "locale === 'zh-CN' ? t('english') : t('chinese')")
content = content.replace("t('appSubtitle\) && <p className=\"max-w-2xl text-sm text-[var(--subtle)]\">{t('appSubtitle\)}</p>", "t('appSubtitle') && <p className=\"max-w-2xl text-sm text-[var(--subtle)]\">{t('appSubtitle')}</p>")
content = content.replace("t('activeFilters\)", "t('activeFilters')")

with open("frontend/src/components/Explorer.tsx", "w") as f:
    f.write(content)
