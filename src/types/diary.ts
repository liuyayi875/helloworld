/** 一篇日志（对应 public.entries 表） */
export interface DiaryEntry {
  id: string;
  user_id: string;
  title: string;
  content: string;
  /** YYYY-MM-DD */
  entry_date: string;
  tags: string[];
  mood: string | null;
  created_at: string;
  updated_at: string;
}

/** 新建 / 编辑日志时提交的字段 */
export interface DiaryEntryInput {
  title: string;
  content: string;
  entry_date: string;
  tags: string[];
  mood: string | null;
}

export const MOODS = ["😊 开心", "😌 平静", "🥰 幸福", "😢 难过", "😤 烦躁", "😴 疲惫", "🤔 思考"] as const;
