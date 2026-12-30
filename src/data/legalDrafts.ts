import type { Locale } from '../types/store';

export type LegalDocKey = 'terms' | 'privacy' | 'refund' | 'disclaimer';

export const LEGAL_DOC_KEYS: LegalDocKey[] = ['terms', 'privacy', 'refund', 'disclaimer'];

export interface LegalDocSection {
  heading: string;
  body: string;
}

export interface LegalDocContent {
  title: string;
  shortLabel: string;
  draftNotice: string;
  closeLabel: string;
  sections: LegalDocSection[];
}

const DRAFT_BANNER: Record<Locale, string> = {
  en: 'Draft for legal review — operator details, governing jurisdiction, and policies must be completed and approved by qualified counsel before external publication.',
  fr: 'Brouillon pour revue juridique — les coordonnées de l’exploitant, la juridiction applicable et les modalités doivent être complétées et validées par un conseil juridique avant publication.',
  it: 'Bozza per revisione legale — i dati del gestore, la giurisdizione applicabile e le condizioni devono essere completati e approvati da un consulente legale prima della pubblicazione.',
  ar: 'مسودة للمراجعة القانونية — يجب استكمال بيانات المشغّل والاختصاص القضائي واعتمادها من مستشار قانوني قبل النشر الخارجي.',
};

const CLOSE_LABEL: Record<Locale, string> = {
  en: 'Close',
  fr: 'Fermer',
  it: 'Chiudi',
  ar: 'إغلاق',
};

export const LEGAL_DOCUMENTS: Record<LegalDocKey, Record<Locale, LegalDocContent>> = {
  terms: {
    en: {
      title: 'Terms of Service (Draft)',
      shortLabel: 'Terms (draft)',
      draftNotice: DRAFT_BANNER.en,
      closeLabel: CLOSE_LABEL.en,
      sections: [
        {
          heading: '1. Scope of the App',
          body: 'Livret is a cloud-backed, single-owner daily business ledger and cashbook PWA designed for independent small retail shops. It is not a barcode POS terminal, certified statutory accounting software, a tax-filing engine, payroll software, or an online payment processor.',
        },
        {
          heading: '2. External Purchase & Manual Activation',
          body: 'All commercial purchases and payments happen directly outside the application. Livret contains no online checkout, payment-card forms, in-app pricing, or automatic recurring subscriptions. After confirming payment externally, the operator manually authorizes the verified email address.',
        },
        {
          heading: '3. Account Isolation & Security',
          body: 'Each authorized, verified email address (via Google Sign-In or passwordless email link) opens an isolated workspace bound to its authenticated owner UID. You are responsible for securing your email or Google account and devices.',
        },
        {
          heading: '4. Suspension, Revocation & Data Preservation',
          body: 'If an account status is set to suspended or revoked, Firestore Security Rules immediately block cloud reads and writes. Existing shop records remain stored and are not automatically deleted. Open tabs re-check authorization when regaining focus or connectivity.',
        },
        {
          heading: '5. Backups & Availability',
          body: 'JSON backups (v2) export 12 data collections (excluding store settings and audit history), and existing stocktakes are never overwritten during restore. Keep regular external backups and retain legally required original receipts and invoices.',
        },
      ],
    },
    fr: {
      title: 'Conditions d’utilisation (Brouillon)',
      shortLabel: 'Conditions (brouillon)',
      draftNotice: DRAFT_BANNER.fr,
      closeLabel: CLOSE_LABEL.fr,
      sections: [
        {
          heading: '1. Objet de l’application',
          body: 'Livret est une application web progressive (PWA) de cahier de gestion quotidien et de livre de caisse pour commerçants indépendants à propriétaire unique. Ce n’est pas une caisse enregistreuse à code-barres, ni un logiciel de comptabilité certifié, ni un outil fiscal ou de paie.',
        },
        {
          heading: '2. Achat externe et activation manuelle',
          body: 'Tous les achats et paiements s’effectuent directement en dehors de l’application. Livret n’intègre aucun paiement en ligne, formulaire de carte bancaire, tarif affiché ni abonnement automatique. L’accès est activé manuellement après confirmation externe du paiement.',
        },
        {
          heading: '3. Isolation et sécurité du compte',
          body: 'Chaque adresse e-mail autorisée et vérifiée (via Google ou lien e-mail sans mot de passe) ouvre un espace isolé lié à son identifiant propriétaire. Vous êtes responsable de la sécurité de votre compte e-mail ou Google et de vos appareils.',
        },
        {
          heading: '4. Suspension, révocation et conservation',
          body: 'Un statut suspendu ou révoqué bloque immédiatement les lectures et écritures cloud via les règles Firestore. Les données enregistrées restent conservées et ne sont pas supprimées automatiquement. Les onglets ouverts revérifient l’autorisation au retour en ligne ou au focus.',
        },
        {
          heading: '5. Sauvegardes et disponibilité',
          body: 'La sauvegarde JSON (v2) exporte 12 collections (hors paramètres boutique et journal d’audit) et ne remplace jamais les inventaires existants lors de la restauration. Conservez des sauvegardes externes régulières ainsi que vos justificatifs légaux originaux.',
        },
      ],
    },
    it: {
      title: 'Termini di servizio (Bozza)',
      shortLabel: 'Termini (bozza)',
      draftNotice: DRAFT_BANNER.it,
      closeLabel: CLOSE_LABEL.it,
      sections: [
        {
          heading: '1. Ambito dell’applicazione',
          body: 'Livret è una PWA gestionale cloud per singolo titolare, pensata come registro quotidiano e libro cassa per piccoli negozi indipendenti. Non è un terminale POS con lettore barcode, né un software contabile certificato, fiscale o paghe.',
        },
        {
          heading: '2. Acquisto esterno e attivazione manuale',
          body: 'Tutti gli acquisti e i pagamenti avvengono direttamente fuori dall’applicazione. Livret non include checkout online, moduli per carte, prezzi interni o abbonamenti automatici. Dopo la conferma esterna del pagamento, l’operatore autorizza manualmente l’e-mail verificata.',
        },
        {
          heading: '3. Isolamento e sicurezza dell’account',
          body: 'Ogni indirizzo e-mail autorizzato e verificato (tramite Google o link e-mail senza password) apre uno spazio isolato legato al proprio UID proprietario. Sei responsabile della sicurezza del tuo account Google o e-mail e dei tuoi dispositivi.',
        },
        {
          heading: '4. Sospensione, revoca e conservazione',
          body: 'Lo stato sospeso o revocato blocca immediatamente letture e scritture cloud tramite le regole Firestore. I dati salvati restano conservati e non vengono eliminati automaticamente. Le schede aperte riverificano l’autorizzazione al ritorno del focus o della rete.',
        },
        {
          heading: '5. Backup e disponibilità',
          body: 'Il backup JSON (v2) esporta 12 raccolte (escluse impostazioni negozio e cronologia audit) e non sovrascrive mai gli inventari esistenti in fase di ripristino. Conserva backup esterni regolari e i documenti fiscali originali richiesti dalla legge.',
        },
      ],
    },
    ar: {
      title: 'شروط الاستخدام (مسودة)',
      shortLabel: 'الشروط (مسودة)',
      draftNotice: DRAFT_BANNER.ar,
      closeLabel: CLOSE_LABEL.ar,
      sections: [
        {
          heading: '1. نطاق التطبيق',
          body: 'Livret هو تطبيق ويب تقدمي (PWA) سحابي لمالك متجر واحد، مخصّص للتسيير اليومي وكتاب الصندوق للمتاجر المستقلة الصغيرة. وهو ليس جهاز كاشير (POS)، ولا نظاماً ضريبياً أو للرواتب، ولا برنامج محاسبة قانونية معتمداً.',
        },
        {
          heading: '2. الشراء الخارجي والتفعيل اليدوي',
          body: 'تتم جميع عمليات الشراء والدفع خارج التطبيق مباشرة. لا يتضمن Livret أي دفع إلكتروني أو نماذج بطاقات بنكية أو تسعير داخلي أو اشتراكات تلقائية. بعد تأكيد الدفع خارجياً، يفوّض المشغّل عنوان بريدك الإلكتروني المؤكّد يدوياً.',
        },
        {
          heading: '3. عزل الحساب والأمان',
          body: 'يفتح كل بريد إلكتروني مفوّض ومؤكّد مساحة عمل معزولة مرتبطة بمعرف المالك الخاص به. أنت مسؤول عن حماية حساب Google أو البريد الإلكتروني وأجهزتك.',
        },
        {
          heading: '4. التعليق والإلغاء وحفظ البيانات',
          body: 'تؤدي حالة الحساب المعلّق أو الملغى إلى منع القراءة والكتابة السحابية فوراً في قواعد أمان Firestore. تبقى سجلات المتجر السحابية محفوظة ولا تُحذف تلقائياً. وتعيد علامات التبويب المفتوحة التحقق من الصلاحية عند العودة أو استعادة الاتصال.',
        },
        {
          heading: '5. النسخ الاحتياطي والتوافر',
          body: 'تصدّر النسخة الاحتياطية JSON (v2) 12 مجموعة بيانات (باستثناء إعدادات المتجر وسجل التدقيق)، ولا يُستبدل سجل الجرد الموجود أبداً عند الاسترجاع. يُنصح بالاحتفاظ بنسخ احتياطية خارجية منتظمة وبالمستندات والوصولات القانونية الأصلية.',
        },
      ],
    },
  },
  privacy: {
    en: {
      title: 'Privacy Policy (Draft)',
      shortLabel: 'Privacy (draft)',
      draftNotice: DRAFT_BANNER.en,
      closeLabel: CLOSE_LABEL.en,
      sections: [
        {
          heading: '1. Data Stored',
          body: 'Livret stores your Firebase Auth identity (verified email, UID), access-list status, shop profile settings, daily sales summaries, returns, purchases, supplier payments, expenses, cash movements, stock counts, customer credit notes, supplier directory, and append-only audit logs.',
        },
        {
          heading: '2. What Is Not Collected',
          body: 'Livret does not collect payment card or billing credentials, and embeds no advertising trackers or third-party data-broker scripts.',
        },
        {
          heading: '3. Isolation & Local Storage',
          body: 'Firestore Security Rules bind every record to ownerUid == request.auth.uid under an active allowlisted email. Locally, browsers store UI preferences, an unsaved quick-entry draft, and an offline mutation queue for 6 core collections (cleared on confirmed sign-out or account deletion). Authenticated API calls use NetworkOnly in the service worker.',
        },
        {
          heading: '4. Export & Deletion',
          body: 'Active users can export CSV files, print A4/PDF reports, download JSON backups (v2, 12 collections), and permanently delete their shop workspace and Auth account from Settings after recent re-authentication.',
        },
      ],
    },
    fr: {
      title: 'Politique de confidentialité (Brouillon)',
      shortLabel: 'Confidentialité (brouillon)',
      draftNotice: DRAFT_BANNER.fr,
      closeLabel: CLOSE_LABEL.fr,
      sections: [
        {
          heading: '1. Données enregistrées',
          body: 'Livret enregistre votre identité Firebase Auth (e-mail vérifié, UID), votre statut d’accès, les paramètres boutique, résumés de ventes, retours, achats, règlements fournisseurs, dépenses, mouvements de caisse, inventaires, crédits clients, fournisseurs et le journal d’audit.',
        },
        {
          heading: '2. Données non collectées',
          body: 'Livret ne collecte aucune donnée de carte bancaire ou de facturation et n’intègre aucun traceur publicitaire ni script de courtier en données.',
        },
        {
          heading: '3. Isolation et stockage local',
          body: 'Les règles Firestore lient chaque document à ownerUid == request.auth.uid sous une adresse e-mail active autorisée. Localement, le navigateur conserve les préférences d’interface, le brouillon rapide et la file hors ligne des 6 collections principales. Le service worker utilise NetworkOnly pour les appels authentifiés.',
        },
        {
          heading: '4. Export et suppression',
          body: 'Les utilisateurs actifs peuvent exporter en CSV, imprimer en A4/PDF, télécharger une sauvegarde JSON (v2, 12 collections) et supprimer définitivement leur boutique et leur compte depuis les Paramètres après ré-authentification.',
        },
      ],
    },
    it: {
      title: 'Informativa sulla privacy (Bozza)',
      shortLabel: 'Privacy (bozza)',
      draftNotice: DRAFT_BANNER.it,
      closeLabel: CLOSE_LABEL.it,
      sections: [
        {
          heading: '1. Dati raccolti',
          body: 'Livret conserva l’identità Firebase Auth (e-mail verificata, UID), lo stato di accesso, le impostazioni del negozio, riepiloghi vendite, resi, acquisti, pagamenti fornitori, spese, movimenti cassa, inventari, crediti clienti, fornitori e cronologia audit.',
        },
        {
          heading: '2. Dati non raccolti',
          body: 'Livret non raccoglie dati di carte bancarie o fatturazione e non include tracker pubblicitari o script di terze parti per la vendita dati.',
        },
        {
          heading: '3. Isolamento e archiviazione locale',
          body: 'Le regole Firestore legano ogni record a ownerUid == request.auth.uid per un’e-mail attiva autorizzata. In locale il browser memorizza preferenze UI, bozza rapida e coda offline delle 6 raccolte principali. Il service worker usa NetworkOnly per le richieste autenticate.',
        },
        {
          heading: '4. Esportazione ed eliminazione',
          body: 'Gli utenti attivi possono esportare CSV, stampare report A4/PDF, scaricare backup JSON (v2, 12 raccolte) ed eliminare definitivamente negozio e account dalle Impostazioni previa riautenticazione.',
        },
      ],
    },
    ar: {
      title: 'سياسة الخصوصية (مسودة)',
      shortLabel: 'الخصوصية (مسودة)',
      draftNotice: DRAFT_BANNER.ar,
      closeLabel: CLOSE_LABEL.ar,
      sections: [
        {
          heading: '1. البيانات المحفوظة',
          body: 'يحفظ Livret هوية حساب Firebase Auth (البريد الإلكتروني المؤكّد ومعرف UID)، وحالة التفويض، وإعدادات المتجر، وملخصات المبيعات اليومية، والمرتجعات، والمشتريات، وأداءات الموردين، والمصاريف، وحركات الصندوق، والجرد، وديون الزبائن، ودليل الموردين، وسجل التعديلات.',
        },
        {
          heading: '2. ما لا يتم جمعه',
          body: 'لا يجمع Livret بيانات البطاقات البنكية أو الفوترة، ولا يتضمن أي متتبعات إعلانية أو برمجيات لبيع البيانات.',
        },
        {
          heading: '3. العزل والتخزين المحلي',
          body: 'تربط قواعد أمان Firestore كل سجل بمعرف المالك الموثّق لبريد إلكتروني مفوّض ونشط. محلياً، يحتفظ المتصفح بتفضيلات الواجهة، ومسودة الإدخال السريع، وطابور التعديلات دون اتصال لـ 6 مجموعات أساسية. يستخدم عامل الخدمة (Service Worker) وضع NetworkOnly لطلبات الحساب الموثّقة.',
        },
        {
          heading: '4. التصدير والحذف',
          body: 'يمكن للمستخدمين النشطين تصدير ملفات CSV وطباعة تقارير A4/PDF وتحميل نسخ احتياطية JSON (v2، 12 مجموعة بيانات)، وحذف المتجر والحساب نهائياً من الإعدادات بعد إعادة التحقق من الهوية.',
        },
      ],
    },
  },
  refund: {
    en: {
      title: 'Refund & Support Policy (Draft)',
      shortLabel: 'Refunds (draft)',
      draftNotice: DRAFT_BANNER.en,
      closeLabel: CLOSE_LABEL.en,
      sections: [
        {
          heading: '1. External Payment & Activation',
          body: 'All Livret purchases are agreed and settled directly outside the application. Access is activated manually once the operator confirms external payment receipt.',
        },
        {
          heading: '2. Refund Requests',
          body: 'Refund requests are handled directly with the operator outside the app according to the purchase agreement and applicable local law. Eligibility windows and review timelines must be completed by the operator before publication.',
        },
        {
          heading: '3. Effect on Stored Data',
          body: 'Setting access to suspended or revoked immediately blocks cloud reads and writes without automatically deleting stored shop records. Download JSON (v2) and CSV backups regularly while active.',
        },
        {
          heading: '4. Support Scope',
          body: 'Support covers access activation, email changes, suspension/restoration inquiries, and technical issues. It does not include accounting, tax filing, or legal advice.',
        },
      ],
    },
    fr: {
      title: 'Politique de remboursement et support (Brouillon)',
      shortLabel: 'Remboursement (brouillon)',
      draftNotice: DRAFT_BANNER.fr,
      closeLabel: CLOSE_LABEL.fr,
      sections: [
        {
          heading: '1. Paiement externe et activation',
          body: 'Tous les achats Livret sont convenus et réglés directement en dehors de l’application. L’accès est activé manuellement après confirmation externe du paiement.',
        },
        {
          heading: '2. Demandes de remboursement',
          body: 'Les demandes de remboursement sont traitées directement avec l’exploitant hors application selon l’accord commercial et la loi applicable. Les délais et conditions doivent être précisés avant publication.',
        },
        {
          heading: '3. Effet sur les données',
          body: 'Une suspension ou révocation bloque immédiatement l’accès cloud sans supprimer automatiquement les enregistrements existants. Exportez régulièrement vos sauvegardes JSON (v2) et CSV tant que votre accès est actif.',
        },
        {
          heading: '4. Périmètre du support',
          body: 'Le support couvre l’activation d’accès, les changements d’adresse e-mail, les demandes de suspension/restauration et les incidents techniques. Il ne fournit pas de conseil comptable, fiscal ou juridique.',
        },
      ],
    },
    it: {
      title: 'Politica rimborsi e supporto (Bozza)',
      shortLabel: 'Rimborsi (bozza)',
      draftNotice: DRAFT_BANNER.it,
      closeLabel: CLOSE_LABEL.it,
      sections: [
        {
          heading: '1. Pagamento esterno e attivazione',
          body: 'Tutti gli acquisti Livret sono concordati e regolati direttamente fuori dall’applicazione. L’accesso viene attivato manualmente dopo la conferma esterna del pagamento.',
        },
        {
          heading: '2. Richieste di rimborso',
          body: 'Le richieste di rimborso sono gestite direttamente con il gestore fuori dall’app secondo l’accordo commerciale e la legge applicabile. Finestre e tempi di verifica vanno completati prima della pubblicazione.',
        },
        {
          heading: '3. Effetto sui dati salvati',
          body: 'La sospensione o revoca blocca subito letture e scritture cloud senza eliminare automaticamente i dati del negozio. Scarica regolarmente backup JSON (v2) e CSV finché l’account è attivo.',
        },
        {
          heading: '4. Ambito del supporto',
          body: 'Il supporto copre attivazioni, cambi e-mail, sospensioni/ripristini e problemi tecnici. Non comprende consulenza contabile, fiscale o legale.',
        },
      ],
    },
    ar: {
      title: 'سياسة الاسترجاع والدعم (مسودة)',
      shortLabel: 'الاسترجاع (مسودة)',
      draftNotice: DRAFT_BANNER.ar,
      closeLabel: CLOSE_LABEL.ar,
      sections: [
        {
          heading: '1. الدفع الخارجي والتفعيل',
          body: 'يتم الاتفاق على جميع مشتريات Livret وتسويتها مباشرة خارج التطبيق. ويُفعَّل الوصول يدوياً بعد تأكيد استلام الدفع خارجياً.',
        },
        {
          heading: '2. طلبات الاسترجاع',
          body: 'تُعالج طلبات الاسترجاع مباشرة مع المشغّل خارج التطبيق وفق اتفاق الشراء والقانون المحلي المعمول به. ويجب تحديد مدد الأهلية ومهل المراجعة قبل النشر.',
        },
        {
          heading: '3. الأثر على البيانات المحفوظة',
          body: 'يؤدي تعليق الوصول أو إلغاؤه إلى حظر القراءة والكتابة السحابية فوراً دون حذف سجلات المتجر تلقائياً. يُنصح بتحميل نسخ JSON (v2) و CSV بانتظام ما دام الحساب نشطاً.',
        },
        {
          heading: '4. نطاق الدعم الفني',
          body: 'يشمل الدعم تفعيل الوصول، وطلبات تغيير البريد الإلكتروني، واستفسارات التعليق أو الاستعادة، والمشكلات التقنية. ولا يشمل الاستشارات المحاسبية أو الضريبية أو القانونية.',
        },
      ],
    },
  },
  disclaimer: {
    en: {
      title: 'Accounting Disclaimer',
      shortLabel: 'Accounting notice',
      draftNotice: DRAFT_BANNER.en,
      closeLabel: CLOSE_LABEL.en,
      sections: [
        {
          heading: '1. Management Aid Only',
          body: 'Livret is a daily management ledger and cashbook based solely on merchant-entered summaries. It is not certified statutory accounting, fiscal cash-register, tax-filing, or payroll software.',
        },
        {
          heading: '2. Key Calculation Limits',
          body: 'Sales without a payment split are flagged as unallocated rather than guessed as cash. Cash register reconciliation records cash supplier payments on their settlement date, while Reports aggregates purchasesPaid on the purchase date. Estimated gross profit and COGS remain unavailable unless opening and closing stock values are entered for the exact period. Changing currency updates formatting without converting historical amounts.',
        },
        {
          heading: '3. Professional Advice & Records',
          body: 'Always verify tax filings, statutory obligations, and financial statements with a qualified accountant, and retain original invoices, receipts, and bank statements as required by local law.',
        },
      ],
    },
    fr: {
      title: 'Avertissement comptable',
      shortLabel: 'Note comptable',
      draftNotice: DRAFT_BANNER.fr,
      closeLabel: CLOSE_LABEL.fr,
      sections: [
        {
          heading: '1. Outil de gestion uniquement',
          body: 'Livret est un cahier de gestion quotidien et livre de caisse basé uniquement sur les résumés saisis par le commerçant. Il ne remplace pas une comptabilité légale certifiée, une caisse fiscale, ni un logiciel fiscal ou de paie.',
        },
        {
          heading: '2. Limites de calcul importantes',
          body: 'Les ventes sans répartition de paiement sont signalées comme non ventilées et ne sont jamais supposées en espèces. La caisse enregistre les règlements fournisseurs à leur date réelle de paiement, tandis que les rapports agrègent les achats payés à la date d’achat. La marge estimée reste indisponible sans saisie du stock d’ouverture et de clôture sur la période exacte. Changer de devise modifie l’affichage sans convertir l’historique.',
        },
        {
          heading: '3. Conseil professionnel et justificatifs',
          body: 'Vérifiez toujours vos déclarations fiscales et états financiers auprès d’un comptable qualifié et conservez vos factures, reçus et relevés bancaires originaux conformément à la loi.',
        },
      ],
    },
    it: {
      title: 'Avviso contabile',
      shortLabel: 'Avviso contabile',
      draftNotice: DRAFT_BANNER.it,
      closeLabel: CLOSE_LABEL.it,
      sections: [
        {
          heading: '1. Solo supporto gestionale',
          body: 'Livret è un registro gestionale quotidiano e libro cassa basato solo sui riepiloghi inseriti dal commerciante. Non è un software di contabilità certificata, registratore fiscale o gestionale paghe.',
        },
        {
          heading: '2. Limiti di calcolo importanti',
          body: 'Le vendite senza ripartizione del pagamento restano segnalate come non ripartite e non vengono stimate in contanti. La cassa scala i pagamenti fornitori in contanti alla data effettiva di pagamento, mentre i report aggregano purchasesPaid alla data di acquisto. Margine lordo e COGS restano non disponibili senza rimanenze iniziali e finali del periodo esatto. Il cambio valuta aggiorna la formattazione senza convertire i valori storici.',
        },
        {
          heading: '3. Consulenza professionale e ricevute',
          body: 'Verifica sempre adempimenti fiscali e bilanci con un commercialista abilitato e conserva fatture, ricevute ed estratti conto originali come richiesto dalla legge locale.',
        },
      ],
    },
    ar: {
      title: 'تنبيه محاسبي',
      shortLabel: 'تنبيه محاسبي',
      draftNotice: DRAFT_BANNER.ar,
      closeLabel: CLOSE_LABEL.ar,
      sections: [
        {
          heading: '1. أداة تسيير يومي فقط',
          body: 'Livret هو دفتر تسيير يومي وكتاب صندوق يعتمد كلياً على الملخصات التي يُدخلها التاجر. وهو ليس برنامج محاسبة قانونية معتمداً ولا جهاز كاشير ضريبياً ولا خدمة إقرارات ضريبية أو رواتب.',
        },
        {
          heading: '2. حدود مهمة في الاحتساب والتقارير',
          body: 'تُصنَّف المبيعات غير المقسّمة حسب طريقة الدفع كغير موزّعة دون افتراض أنها نقدية. تسجّل مطابقة الصندوق دفعات الموردين النقدية في تاريخ أدائها الفعلي، بينما تجمع التقارير المبالغ المدفوعة في تاريخ الشراء. ويبقى تقدير هامش الربح وتكلفة البضاعة المباعة غير متاح ما لم تُدخل قيمة المخزون الافتتاحي والختامي لنفس الفترة. كما يغيّر تبديل العملة صيغة العرض فقط دون تحويل أسعار الصرف للسجلات السابقة.',
        },
        {
          heading: '3. الاستشارة المهنية وحفظ الوثائق',
          body: 'تحقق دائماً من التزاماتك الضريبية وتصريحاتك المالية مع محاسب معتمد، واحتفظ بالفواتير والإيصالات وكشوف الحسابات البنكية الأصلية وفق القانون المحلي.',
        },
      ],
    },
  },
};
