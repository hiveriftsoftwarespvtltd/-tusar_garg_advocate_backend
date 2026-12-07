import {
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Faq, FaqDocument, FaqPlacement } from './schemas/faq.schema';

const VALID_PLACEMENTS: FaqPlacement[] = [
  'HOME',
  'ABOUT',
  'LAWS',
  'LAW_CATEGORY',
  'COURTS',
  'COURT_PROFILE',
  'JUDGMENTS',
  'BARE_ACTS',
  'LEGAL_DRAFTS',
  'JUDICIARY',
  'COLLEGES',
  'JOBS',
  'RESOURCES',
  'BOTH',
  'ALL_PAGES',
];

const PRACTICE_SLUG_ALIASES: Record<string, string> = {
  'taxation-law': 'tax-law',
  'environmental-law': 'environment-law',
  'insolvency-and-bankruptcy': 'insolvency-bankruptcy',
  'labour-and-service-law': 'labour-law',
  'civil-litigation': 'civil-law',
};

function normalizePracticeSlug(raw?: string): string {
  const cleaned = (raw || '').trim().toLowerCase();
  if (!cleaned) return '';
  if (cleaned === 'all') return 'ALL';
  if (PRACTICE_SLUG_ALIASES[cleaned]) {
    return PRACTICE_SLUG_ALIASES[cleaned];
  }
  const withoutAnd = cleaned.replace(/-and-/g, '-');
  return PRACTICE_SLUG_ALIASES[withoutAnd] || withoutAnd;
}

function normalizeStateSlug(raw?: string): string {
  const cleaned = (raw || '').trim().toLowerCase();
  if (!cleaned || cleaned === 'all') return 'ALL';
  return cleaned.replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'ALL';
}

const DEFAULT_FAQS: Array<{
  question: string;
  answer: string;
  category: string;
  placement: FaqPlacement;
  displayOrder: number;
  isActive: boolean;
}> = [
  {
    question: 'What is an Advocate-on-Record (AOR) at the Supreme Court of India?',
    answer:
      'Under the Supreme Court Rules, 2013 framed pursuant to Article 145 of the Constitution of India, only an Advocate-on-Record (AOR) is entitled to act, file appearances, enter caveats, and submit pleadings before the Supreme Court Registry. Advocate Tushar Garg is a registered Advocate-on-Record (Reg. No. 4215) authorized to file and conduct proceedings before the Apex Court.',
    category: 'Supreme Court & AOR',
    placement: 'BOTH',
    displayOrder: 1,
    isActive: true,
  },
  {
    question: 'What types of matters are handled by the Chambers of Advocate Tushar Garg?',
    answer:
      'The Chambers handle Special Leave Petitions (SLPs under Article 136), Constitutional Writ Petitions (Articles 32 and 226), Transfer Petitions, Review Petitions, Civil and Criminal Appeals, Bail matters, Commercial Arbitration, NCLT/NCLAT Insolvency proceedings, and statutory tribunal litigation across India.',
    category: 'Practice Areas',
    placement: 'BOTH',
    displayOrder: 2,
    isActive: true,
  },
  {
    question: 'Within what timeframe must a Special Leave Petition (SLP) be filed?',
    answer:
      'Generally, a Special Leave Petition against a final judgment or order of a High Court or Tribunal must be filed within 90 days from the date of the impugned order (or 60 days if a certificate of fitness to appeal was refused by the High Court), subject to exclusions for time spent obtaining certified copies and condonation of delay upon sufficient cause.',
    category: 'Supreme Court & AOR',
    placement: 'BOTH',
    displayOrder: 3,
    isActive: true,
  },
  {
    question: 'Does the Chambers appear only before the Supreme Court or also in High Courts and Tribunals?',
    answer:
      'Alongside regular practice before the Supreme Court of India, Advocate Tushar Garg and the Chambers regularly appear and coordinate matters before the High Court of Delhi, Punjab & Haryana High Court, other State High Courts, District & Sessions Courts, and specialized statutory tribunals including NCLT, NCLAT, NGT, NCDRC, CAT, and DRAT.',
    category: 'Courts & Jurisdiction',
    placement: 'BOTH',
    displayOrder: 4,
    isActive: true,
  },
  {
    question: 'How can I share case documents or schedule a consultation with the Chambers?',
    answer:
      'You can submit a formal inquiry through the Contact Chambers page or call +91-7206810681 during working hours (Monday to Saturday, 10:00 AM to 7:30 PM). For initial evaluation of an appeal or SLP, keeping the impugned order, lower court pleadings, and list of dates ready helps streamline the legal review.',
    category: 'Consultation & Process',
    placement: 'BOTH',
    displayOrder: 5,
    isActive: true,
  },
  {
    question: 'Where are the Chambers of Advocate Tushar Garg located?',
    answer:
      'The Chambers operate from Tilak Marg, Supreme Court of India, New Delhi – 110001, and the Chambers Office at Flat No. 7, 2nd Floor, D-1, Kalindi Colony, New Delhi – 110065.',
    category: 'General & Chambers',
    placement: 'ABOUT',
    displayOrder: 6,
    isActive: true,
  },
  {
    question: 'What Central and State Bare Acts are covered in the Laws directory?',
    answer:
      'The Practise Areas & Laws directory covers major Indian legislation including the Constitution of India, Bharatiya Nyaya Sanhita (BNS), Bharatiya Nagarik Suraksha Sanhita (BNSS), Bharatiya Sakshya Adhiniyam (BSA), Code of Civil Procedure (CPC), Insolvency and Bankruptcy Code (IBC), Arbitration & Conciliation Act, and key corporate, commercial, and regulatory enactments.',
    category: 'Bare Acts & Statutes',
    placement: 'LAWS',
    displayOrder: 7,
    isActive: true,
  },
  {
    question: 'Does the Laws section reflect recent criminal law reforms replacing IPC, CrPC, and the Evidence Act?',
    answer:
      'Yes. The directory includes the new criminal codes—Bharatiya Nyaya Sanhita (BNS), 2023; Bharatiya Nagarik Suraksha Sanhita (BNSS), 2023; and Bharatiya Sakshya Adhiniyam (BSA), 2023—alongside foundational statutes and section-wise references for comparative legal research.',
    category: 'Criminal Laws (BNS / BNSS / BSA)',
    placement: 'LAWS',
    displayOrder: 8,
    isActive: true,
  },
  {
    question: 'Are the Bare Acts and statutory summaries intended as formal legal advice?',
    answer:
      'No. In compliance with Bar Council of India rules, the Bare Acts, statutory notes, and notifications presented here are strictly for informational and legal awareness purposes and do not constitute solicitation or formal legal advice.',
    category: 'Bare Acts & Statutes',
    placement: 'LAWS',
    displayOrder: 9,
    isActive: true,
  },
  {
    question: 'What is the difference in appellate jurisdiction between a High Court and the Supreme Court of India?',
    answer:
      'Each State High Court exercises original, writ (Article 226), and appellate jurisdiction within its territorial limits, whereas the Supreme Court of India is the final Constitutional and Appellate Court for the entire nation under Articles 32, 131–136 of the Constitution.',
    category: 'Courts & Judicial Forums',
    placement: 'COURTS',
    displayOrder: 10,
    isActive: true,
  },
  {
    question: 'How do specialized statutory tribunals like NCLT, NCLAT, NGT, and CAT fit into India’s court hierarchy?',
    answer:
      'Statutory tribunals adjudicate domain-specific disputes (such as IBC insolvency before NCLT/NCLAT, environmental matters before NGT, and service disputes before CAT). Their orders are subject to statutory appeal (often directly to the Supreme Court or Appellate Tribunal) and constitutional judicial review.',
    category: 'Tribunals & e-Courts',
    placement: 'COURTS',
    displayOrder: 11,
    isActive: true,
  },
  {
    question: 'How can litigants check case status, cause lists, and orders across Indian courts?',
    answer:
      'Case status, daily cause lists, and uploaded orders for District Courts and High Courts are publicly accessible through the official e-Courts Services portal and respective High Court / Supreme Court websites referenced in the directory.',
    category: 'Tribunals & e-Courts',
    placement: 'COURTS',
    displayOrder: 12,
    isActive: true,
  },
  {
    question: 'How can I check my case status, next hearing date, or daily cause list for a District Court?',
    answer:
      'You can check live case status, daily cause lists, and uploaded orders through the official District e-Courts portal linked on the court profile using your 16-digit CNR number, Case Number, Party Name, or Filing Number.',
    category: 'District Courts & Court Profiles',
    placement: 'COURT_PROFILE',
    displayOrder: 13,
    isActive: true,
  },
  {
    question: 'How do I obtain certified copies of orders, decrees, or judgments from a District & Sessions Court?',
    answer:
      'Certified copies can be applied for before the Copying Agency / Judicial Registry of the concerned District Court complex by submitting a copying application with the case title, case number, date of order, and prescribed court fee stamps.',
    category: 'District Courts & Court Profiles',
    placement: 'COURT_PROFILE',
    displayOrder: 14,
    isActive: true,
  },
  {
    question: 'What is the appellate remedy against an order or decree passed by a District & Sessions Court?',
    answer:
      'Depending on the nature of the order and statute, an aggrieved party may prefer a First/Second Appeal, Criminal Appeal, Revision, or Supervisory Petition (Article 227) before the jurisdictional High Court, and thereafter approach the Supreme Court of India via Special Leave Petition (Article 136) through an Advocate-on-Record.',
    category: 'District Courts & Court Profiles',
    placement: 'COURT_PROFILE',
    displayOrder: 15,
    isActive: true,
  },
  {
    question: 'What are the standard court hours and holiday schedules for District Courts in India?',
    answer:
      'Most District & Sessions Courts operate from 10:00 AM to 4:30 PM or 5:00 PM on working weekdays (Monday to Saturday, excluding second/designated Saturdays and gazetted holidays notified in the respective High Court calendar).',
    category: 'District Courts & Court Profiles',
    placement: 'COURT_PROFILE',
    displayOrder: 16,
    isActive: true,
  },
  {
    question: 'What is a Neutral Citation (such as INSC) in Supreme Court and High Court judgments?',
    answer:
      'A Neutral Citation is a uniform, court-issued digital identifier assigned to judgments regardless of publisher—for example, "2024 INSC 123" for Supreme Court of India rulings—making it easy to locate and verify official judgments across e-SCR and High Court portals.',
    category: 'Citations & e-SCR',
    placement: 'JUDGMENTS',
    displayOrder: 17,
    isActive: true,
  },
  {
    question: 'How does binding precedent (Article 141) apply to Supreme Court judgments across India?',
    answer:
      'Under Article 141 of the Constitution of India, the law declared by the Supreme Court is binding on all High Courts, District Courts, and Tribunals within the territory of India.',
    category: 'Judgments & Precedents',
    placement: 'JUDGMENTS',
    displayOrder: 18,
    isActive: true,
  },
  {
    question: 'Can the ratio decidendi of a judgment be filtered by court, year, or subject area?',
    answer:
      'Yes. In the Judgments Archive you can filter rulings by Court (Supreme Court or High Courts), browse by Legal Subject (Constitutional, Criminal, Civil, Corporate, Tax, Arbitration, and more), or search by case name, citation, and legal issue.',
    category: 'Judgments & Precedents',
    placement: 'JUDGMENTS',
    displayOrder: 19,
    isActive: true,
  },
  {
    question: 'Are the Bare Act PDFs sourced from official government gazettes?',
    answer:
      'Yes. The Bare Acts repository curates official statutory texts from IndiaCode, the Gazette of India (eGazette), and respective Central Ministries for reliable legal reference.',
    category: 'Bare Acts & Statutes',
    placement: 'BARE_ACTS',
    displayOrder: 20,
    isActive: true,
  },
  {
    question: 'Does the Bare Acts directory include both the 2023 Criminal Codes (BNS, BNSS, BSA) and earlier enactments?',
    answer:
      'Yes. Both the Bharatiya Nyaya Sanhita (BNS), Bharatiya Nagarik Suraksha Sanhita (BNSS), and Bharatiya Sakshya Adhiniyam (BSA), 2023 as well as foundational enactments like IPC, CrPC, and the Indian Evidence Act are indexed for comparative research.',
    category: 'Criminal Laws (BNS / BNSS / BSA)',
    placement: 'BARE_ACTS',
    displayOrder: 21,
    isActive: true,
  },
  {
    question: 'Can I search Bare Acts by category, ministry, or year of enactment?',
    answer:
      'Yes. You can use the instant search bar and category tabs (Constitutional, Criminal, Civil & Procedural, Corporate & Commercial, and Special Acts) on the Bare Acts page to filter statutes and download their official PDFs.',
    category: 'Bare Acts & Statutes',
    placement: 'BARE_ACTS',
    displayOrder: 22,
    isActive: true,
  },
  {
    question: 'What categories of legal drafts and formats are available in this repository?',
    answer:
      'The Legal Drafts repository includes illustrative templates across Statutory Demand Notices (such as Section 138 NI Act and Section 80 CPC), Court Petitions & Bail Applications, Affidavits, Agreements, and Power of Attorney formats.',
    category: 'Legal Drafts & Notices',
    placement: 'LEGAL_DRAFTS',
    displayOrder: 26,
    isActive: true,
  },
  {
    question: 'Do affidavits, agreements, and Power of Attorney drafts require stamp duty and notarization?',
    answer:
      'Yes. Stamp duty varies by State Stamp Act and instrument type, and many affidavits, indemnities, and Powers of Attorney require execution before an Oath Commissioner, Notary Public, or Sub-Registrar for legal validity.',
    category: 'Legal Drafts & Notices',
    placement: 'LEGAL_DRAFTS',
    displayOrder: 27,
    isActive: true,
  },
  {
    question: 'Can a template draft be filed directly in court without case-specific legal customization?',
    answer:
      'Sample drafts are provided strictly for reference and legal awareness. Before issuing a legal notice or filing a petition before a court, facts, jurisdiction, limitation periods, statutory provisions, and court fees should be reviewed by a qualified Advocate.',
    category: 'Legal Drafts & Notices',
    placement: 'LEGAL_DRAFTS',
    displayOrder: 28,
    isActive: true,
  },
  {
    question: 'What are the three stages of State Judicial Services (PCS-J / Civil Judge) examinations in India?',
    answer:
      'Most State Judicial Services examinations follow a three-stage selection process: (1) Preliminary Examination (objective screening test), (2) Mains Written Examination (substantive & procedural law papers, judgment writing, and language papers), and (3) Viva-Voce / Personal Interview conducted by the respective High Court or State PSC.',
    category: 'Judiciary Exams (PCS-J / DJS)',
    placement: 'JUDICIARY',
    displayOrder: 29,
    isActive: true,
  },
  {
    question: 'Are the new criminal laws (BNS, BNSS, BSA 2023) included in Judiciary exam syllabi?',
    answer:
      'Yes. State High Courts and Public Service Commissions have updated judicial examination syllabi to incorporate the Bharatiya Nyaya Sanhita (BNS), Bharatiya Nagarik Suraksha Sanhita (BNSS), and Bharatiya Sakshya Adhiniyam (BSA), 2023 alongside core Civil, Constitutional, and Local Laws.',
    category: 'Judiciary Exams (PCS-J / DJS)',
    placement: 'JUDICIARY',
    displayOrder: 30,
    isActive: true,
  },
  {
    question: 'What is the basic eligibility criteria for Civil Judge (Junior Division) vs Higher Judicial Service (HJS)?',
    answer:
      'For Civil Judge (Junior Division / PCS-J), candidates typically require an LL.B. degree recognized by the Bar Council of India (alongside any practice requirement notified by the High Court/Supreme Court). For Higher Judicial Service (District Judge / HJS), candidates generally require at least 7 years of continuous practice as an Advocate.',
    category: 'Judiciary Exams (PCS-J / DJS)',
    placement: 'JUDICIARY',
    displayOrder: 31,
    isActive: true,
  },
  {
    question: 'What is the difference between a 5-Year Integrated LL.B. and a 3-Year LL.B. degree in India?',
    answer:
      'A 5-Year Integrated LL.B. (such as B.A. LL.B., B.B.A. LL.B., or B.Com. LL.B.) is pursued immediately after Class 12, whereas a 3-Year LL.B. is a graduate-entry law degree open to candidates who already hold a recognized Bachelor’s degree in any discipline.',
    category: 'Law Colleges & NLUs',
    placement: 'COLLEGES',
    displayOrder: 32,
    isActive: true,
  },
  {
    question: 'Which entrance examinations govern admissions to National Law Universities (NLUs) and central law faculties?',
    answer:
      'Admissions to most National Law Universities (including NLSIU Bengaluru and NALSAR Hyderabad) are governed by CLAT, NLU Delhi conducts AILET, and several central and state universities admit candidates through CUET-UG / CUET-PG or state-level law entrance tests.',
    category: 'Law Colleges & NLUs',
    placement: 'COLLEGES',
    displayOrder: 33,
    isActive: true,
  },
  {
    question: 'Is clearing AIBE mandatory after completing LL.B. to practice law in Indian courts?',
    answer:
      'Yes. After obtaining a Bar Council of India-recognized LL.B. degree and enrolling with a State Bar Council, an advocate must pass the All India Bar Examination (AIBE) to receive the Certificate of Practice for regular appearance before courts in India.',
    category: 'Law Colleges & NLUs',
    placement: 'COLLEGES',
    displayOrder: 34,
    isActive: true,
  },
  {
    question: 'Who is eligible to apply for Supreme Court and High Court Law Internships?',
    answer:
      'Law students enrolled in recognized 5-year integrated LL.B. or 3-year LL.B. programs across India are eligible for chamber, tribunal, and Supreme Court/High Court internships, subject to academic year requirements and application windows set by the respective office or institution.',
    category: 'Legal Jobs & Internships',
    placement: 'JOBS',
    displayOrder: 35,
    isActive: true,
  },
  {
    question: 'What is a Judicial Clerkship (Law Clerk-cum-Research Associate) and how are selections made?',
    answer:
      'Judicial Clerkships at the Supreme Court of India and High Courts allow final-year law students and recent LL.B. graduates to assist Hon’ble Judges with legal research, case briefs, and judgment preparation. Selection is based on online exams/screening and interviews conducted under official court notifications.',
    category: 'Legal Jobs & Internships',
    placement: 'JOBS',
    displayOrder: 36,
    isActive: true,
  },
  {
    question: 'Are the job and internship deadlines updated directly from official portals?',
    answer:
      'Yes. All Law Officer vacancies, PSU legal openings, Public Prosecutor notifications, clerkships, and internships listed here reference official recruitment circulars and institutional portals so applicants can verify eligibility and submit applications before closing dates.',
    category: 'Legal Jobs & Internships',
    placement: 'JOBS',
    displayOrder: 37,
    isActive: true,
  },
  {
    question: 'What types of guides and reference materials are included in Legal Resources?',
    answer:
      'The Legal Resources hub compiles A–Z Legal Glossaries, foundational Latin Legal Maxims with case citations, Court Filing & Litigation Procedures, and practical reference guides across Constitutional, Criminal, Civil, and Commercial law.',
    category: 'Legal Resources & Maxims',
    placement: 'RESOURCES',
    displayOrder: 38,
    isActive: true,
  },
  {
    question: 'How are Latin legal maxims applied by Indian Courts?',
    answer:
      'Foundational maxims such as "Nemo Judex In Causa Sua" (rule against bias), "Audi Alteram Partem" (right to a fair hearing), and "Actus Non Facit Reum Nisi Mens Sit Rea" underpin principles of Natural Justice and statutory interpretation relied upon by the Supreme Court and High Courts.',
    category: 'Legal Resources & Maxims',
    placement: 'RESOURCES',
    displayOrder: 39,
    isActive: true,
  },
  {
    question: 'Can I search and filter Legal Resources by category or keyword?',
    answer:
      'Yes. You can filter entries across Glossary, Maxims, Procedures, and Guides tabs or search by legal term, statute, or landmark judgment to open structured notes and key takeaways.',
    category: 'Legal Resources & Maxims',
    placement: 'RESOURCES',
    displayOrder: 40,
    isActive: true,
  },
];

@Injectable()
export class FaqsService implements OnModuleInit {
  constructor(
    @InjectModel(Faq.name)
    private faqModel: Model<FaqDocument>,
  ) {}

  async onModuleInit() {
    const count = await this.faqModel.countDocuments().exec();
    if (count === 0) {
      await this.faqModel.insertMany(DEFAULT_FAQS);
    }
  }

  async findPublic(placement?: string, slug?: string) {
    const filter: Record<string, any> = { isActive: true };
    const normalized = (placement || '').trim().toUpperCase();

    if (normalized === 'HOME' || normalized === 'ABOUT') {
      filter.placement = { $in: [normalized, 'BOTH', 'ALL_PAGES'] };
    } else if (normalized === 'LAWS') {
      filter.placement = { $in: ['LAWS', 'ALL_PAGES'] };
    } else if (normalized === 'COURTS') {
      filter.placement = { $in: ['COURTS', 'ALL_PAGES'] };
    } else if (normalized === 'COURT_PROFILE') {
      const stateSlug = normalizeStateSlug(slug);
      if (stateSlug && stateSlug !== 'ALL') {
        filter.$or = [
          { placement: 'ALL_PAGES' },
          {
            placement: 'COURT_PROFILE',
            targetSlug: { $in: [stateSlug, 'ALL', ''] },
          },
        ];
      } else {
        filter.$or = [{ placement: 'ALL_PAGES' }, { placement: 'COURT_PROFILE' }];
      }
    } else if (normalized === 'JUDGMENTS') {
      filter.placement = { $in: ['JUDGMENTS', 'ALL_PAGES'] };
    } else if (normalized === 'BARE_ACTS') {
      filter.placement = { $in: ['BARE_ACTS', 'ALL_PAGES'] };
    } else if (normalized === 'LEGAL_DRAFTS') {
      filter.placement = { $in: ['LEGAL_DRAFTS', 'ALL_PAGES'] };
    } else if (normalized === 'JUDICIARY') {
      filter.placement = { $in: ['JUDICIARY', 'ALL_PAGES'] };
    } else if (normalized === 'COLLEGES') {
      filter.placement = { $in: ['COLLEGES', 'ALL_PAGES'] };
    } else if (normalized === 'JOBS') {
      filter.placement = { $in: ['JOBS', 'ALL_PAGES'] };
    } else if (normalized === 'RESOURCES') {
      filter.placement = { $in: ['RESOURCES', 'ALL_PAGES'] };
    } else if (normalized === 'LAW_CATEGORY') {
      const canonicalSlug = normalizePracticeSlug(slug);
      if (canonicalSlug && canonicalSlug !== 'ALL') {
        filter.$or = [
          { placement: 'ALL_PAGES' },
          {
            placement: 'LAW_CATEGORY',
            targetSlug: { $in: [canonicalSlug, 'ALL', ''] },
          },
        ];
      } else {
        filter.$or = [{ placement: 'ALL_PAGES' }, { placement: 'LAW_CATEGORY' }];
      }
    }

    return this.faqModel
      .find(filter)
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean()
      .exec();
  }

  async findAllAdmin() {
    return this.faqModel
      .find()
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean()
      .exec();
  }

  async findOne(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid FAQ ID');
    }
    const faq = await this.faqModel.findById(id).lean().exec();
    if (!faq) {
      throw new NotFoundException(`FAQ with ID ${id} not found`);
    }
    return faq;
  }

  async create(data: any) {
    const question = (data?.question || '').trim();
    const answer = (data?.answer || '').trim();

    if (!question || !answer) {
      throw new BadRequestException('Question and answer are required');
    }

    const normalizedPlacement = (data?.placement || '').toUpperCase() as FaqPlacement;
    const placement: FaqPlacement = VALID_PLACEMENTS.includes(normalizedPlacement)
      ? normalizedPlacement
      : 'BOTH';

    const targetSlug =
      placement === 'LAW_CATEGORY'
        ? normalizePracticeSlug(data?.targetSlug) || 'ALL'
        : placement === 'COURT_PROFILE'
          ? normalizeStateSlug(data?.targetSlug) || 'ALL'
          : '';

    const newFaq = new this.faqModel({
      question,
      answer,
      category: (data?.category || 'General & Chambers').trim(),
      placement,
      targetSlug,
      displayOrder: Number.isFinite(Number(data?.displayOrder))
        ? Number(data.displayOrder)
        : 0,
      isActive: data?.isActive !== undefined ? Boolean(data.isActive) : true,
    });

    return newFaq.save();
  }

  async update(id: string, data: any) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid FAQ ID');
    }

    const existing = await this.faqModel.findById(id).exec();
    if (!existing) {
      throw new NotFoundException(`FAQ with ID ${id} not found`);
    }

    if (data?.question !== undefined) {
      const q = String(data.question).trim();
      if (!q) throw new BadRequestException('Question cannot be empty');
      existing.question = q;
    }

    if (data?.answer !== undefined) {
      const a = String(data.answer).trim();
      if (!a) throw new BadRequestException('Answer cannot be empty');
      existing.answer = a;
    }

    if (data?.category !== undefined) {
      existing.category = String(data.category).trim() || 'General & Chambers';
    }

    if (data?.placement !== undefined) {
      const p = String(data.placement).toUpperCase() as FaqPlacement;
      if (VALID_PLACEMENTS.includes(p)) {
        existing.placement = p;
      }
    }

    if (existing.placement === 'LAW_CATEGORY') {
      if (data?.targetSlug !== undefined) {
        existing.targetSlug = normalizePracticeSlug(String(data.targetSlug)) || 'ALL';
      } else if (!existing.targetSlug) {
        existing.targetSlug = 'ALL';
      }
    } else if (existing.placement === 'COURT_PROFILE') {
      if (data?.targetSlug !== undefined) {
        existing.targetSlug = normalizeStateSlug(String(data.targetSlug)) || 'ALL';
      } else if (!existing.targetSlug) {
        existing.targetSlug = 'ALL';
      }
    } else {
      existing.targetSlug = '';
    }

    if (data?.displayOrder !== undefined && Number.isFinite(Number(data.displayOrder))) {
      existing.displayOrder = Number(data.displayOrder);
    }

    if (data?.isActive !== undefined) {
      existing.isActive = Boolean(data.isActive);
    }

    return existing.save();
  }

  async toggleStatus(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid FAQ ID');
    }

    const existing = await this.faqModel.findById(id).exec();
    if (!existing) {
      throw new NotFoundException(`FAQ with ID ${id} not found`);
    }

    existing.isActive = !existing.isActive;
    return existing.save();
  }

  async delete(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid FAQ ID');
    }

    const deleted = await this.faqModel.findByIdAndDelete(id).exec();
    if (!deleted) {
      throw new NotFoundException(`FAQ with ID ${id} not found`);
    }
    return { success: true, message: 'FAQ deleted successfully' };
  }
}
