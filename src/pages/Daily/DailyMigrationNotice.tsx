import { useEffect } from 'react';
// Images
import logo from '@assets/images/tarde-divertida-logo.svg?url';
// Sass
import styles from './DailyMigrationNotice.module.scss';

/**
 * Announces the new Daily home without loading application services.
 */
export function DailyMigrationNotice() {
  useEffect(() => {
    const previousTitle = document.title;
    const previousLanguage = document.documentElement.lang;
    document.title = 'TD Diário está de casa nova';
    document.documentElement.lang = 'pt-BR';
    return () => {
      document.title = previousTitle;
      document.documentElement.lang = previousLanguage;
    };
  }, []);

  return (
    <main className={styles.notice}>
      <img
        className={styles.logo}
        src={logo}
        alt="Tarde Divertida"
      />
      <p className={styles.message}>
        O TD Diário está de casa nova, atualize seus favoritos e clique no link abaixo para jogar!
      </p>
      <a
        className={styles.link}
        href="https://diario.kavispires.com"
      >
        diario.kavispires.com
      </a>
    </main>
  );
}
