import { CssVariables, IconInfo16, Tooltip, colors } from '@dhis2/ui'
import React, { useRef } from 'react'
import classes from './App.module.css'
import MenuManagement from './components/MenuManagement/index.jsx'
import { useTopAppsSupported } from './featureSupport.js'
import i18n from './locales/index.js'

const App = () => {
    const titleRef = useRef(null)
    const hint = i18n.t('Changes here only affect your own menu.')
    const grouped = useTopAppsSupported()

    return (
        <>
            <CssVariables spacers colors theme elevations />
            <div className={classes.container}>
                <header>
                    <div className={classes.titleRow}>
                        <h1
                            ref={titleRef}
                            tabIndex={-1}
                            className={classes.title}
                        >
                            {i18n.t('Menu Management')}
                        </h1>
                        <Tooltip content={hint}>
                            <span
                                role="img"
                                aria-label={hint}
                                className={classes.hint}
                            >
                                <IconInfo16 color={colors.grey600} />
                            </span>
                        </Tooltip>
                    </div>
                    <p className={classes.description}>
                        {grouped
                            ? i18n.t(
                                  'Drag apps to reorder them, or move them between groups.'
                              )
                            : i18n.t('Drag apps to reorder them.')}
                    </p>
                </header>
                <MenuManagement titleRef={titleRef} grouped={grouped} />
            </div>
        </>
    )
}

export default App
