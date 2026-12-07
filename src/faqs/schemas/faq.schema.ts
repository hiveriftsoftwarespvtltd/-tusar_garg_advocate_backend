import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type FaqDocument = Faq & Document;

export type FaqPlacement =
  | 'BOTH'
  | 'HOME'
  | 'ABOUT'
  | 'LAWS'
  | 'LAW_CATEGORY'
  | 'COURTS'
  | 'COURT_PROFILE'
  | 'JUDGMENTS'
  | 'BARE_ACTS'
  | 'LEGAL_DRAFTS'
  | 'JUDICIARY'
  | 'COLLEGES'
  | 'JOBS'
  | 'RESOURCES'
  | 'ALL_PAGES';

@Schema({ timestamps: true })
export class Faq {
  @Prop({ required: true, trim: true })
  question: string;

  @Prop({ required: true, trim: true })
  answer: string;

  @Prop({ default: 'General & Chambers', trim: true })
  category: string;

  @Prop({
    type: String,
    enum: [
      'BOTH',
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
      'ALL_PAGES',
    ],
    default: 'BOTH',
  })
  placement: FaqPlacement;

  @Prop({ default: '', trim: true })
  targetSlug: string;

  @Prop({ default: 0 })
  displayOrder: number;

  @Prop({ default: true })
  isActive: boolean;
}

export const FaqSchema = SchemaFactory.createForClass(Faq);
