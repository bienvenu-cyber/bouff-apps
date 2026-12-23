import React, { useContext } from 'react'
import { TouchableOpacity } from 'react-native'
import { SvgXml } from 'react-native-svg'
import styles from './styles'
import Spinner from '../../../components/Spinner/Spinner'
import { theme } from '../../../utils/themeColors'
import ThemeContext from '../../ThemeContext/ThemeContext'
import TextDefault from '../../../components/Text/TextDefault/TextDefault'
import { alignment } from '../../../utils/alignment'
import { useTranslation } from 'react-i18next'


// Logo officiel Google (quatre couleurs), tel que l'exige sa charte.
const GOOGLE_G = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>`

const FdGoogleBtn = props => {
  const { t, i18n } = useTranslation()
  const themeContext = useContext(ThemeContext)
  const currentTheme = { isRTL: i18n.dir() === "rtl", ...theme[themeContext.ThemeValue] }

  const dark = themeContext.ThemeValue === 'Dark'

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      accessibilityRole='button'
      accessibilityLabel={t('ContinueWithGoogle')}
      style={[
        styles(currentTheme).mainContainer,
        dark
          ? { backgroundColor: '#131314', borderColor: '#8E918F', borderWidth: 1 }
          : { backgroundColor: '#FFFFFF', borderColor: '#747775', borderWidth: 1 }
      ]}
      onPressIn={props?.onPressIn}
      onPress={props?.onPress}>
      {props?.loadingIcon ? (
        <Spinner
        backColor='transparent'
          spinnerColor={currentTheme.main}
        />
      ) : (
        <>
          <SvgXml xml={GOOGLE_G} width={18} height={18} accessible={false} />
          <TextDefault H4 center textColor={dark ? '#E3E3E3' : '#1F1F1F'} bold>
            {t('ContinueWithGoogle')}
          </TextDefault>
        </>
      )}
    </TouchableOpacity>
  )
}

export default FdGoogleBtn
