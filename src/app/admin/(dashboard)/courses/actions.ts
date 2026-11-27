"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { assertAdmin, assertOwner } from "@/lib/admin-guard";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { slugify } from "@/lib/utils";
import { MAX_ACCESS_DAYS } from "@/lib/orders";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const optStr = (f: FormData, k: string) => str(f, k) || null;
const int = (f: FormData, k: string) => {
  const n = parseInt(str(f, k).replace(/\D/g, ""), 10);
  return Number.isFinite(n) ? n : null;
};

/** "12:34" | "1:02:03" | "754" -> giây */
function parseDuration(s: string) {
  if (!s) return 0;
  const parts = s.split(":").map((p) => parseInt(p, 10) || 0);
  return parts.reduce((acc, p) => acc * 60 + p, 0);
}

/** Nhận cả link (youtu.be/…, youtube.com/watch?v=…, /shorts/…, /embed/…) lẫn ID trơn */
function youtubeId(s: string) {
  if (!s) return null;
  const m = s.match(/(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live)\/)([\w-]{11})/);
  return m ? m[1] : s;
}

function refresh(courseId?: string) {
  revalidatePath("/admin/courses");
  if (courseId) revalidatePath(`/admin/courses/${courseId}`);
  revalidatePath("/", "layout");
}

export async function createCourse(form: FormData) {
  const actor = await assertAdmin("createCourse", form);
  const title = str(form, "title");
  if (!title) return;
  const db = createAdminSupabase();
  const { data, error } = await db
    .from("courses")
    .insert({ title, slug: slugify(str(form, "slug") || title), price_vnd: actor.role === "staff" ? 0 : int(form, "price") ?? 0, access_days: MAX_ACCESS_DAYS, is_published: false })
    .select("id")
    .single();
  if (error) throw new Error(error.code === "23505" ? "Đường dẫn (slug) đã tồn tại" : error.message);
  refresh();
  redirect(`/admin/courses/${data.id}`);
}

export async function updateCourse(form: FormData) {
  const actor = await assertAdmin("updateCourse", form);
  const id = str(form, "id");
  const outcomes = str(form, "outcomes").split("\n").map((s) => s.trim()).filter(Boolean);
  const db = createAdminSupabase();
  const row: Record<string, unknown> = {
    title: str(form, "title"),
    slug: slugify(str(form, "slug")),
    subtitle: optStr(form, "subtitle"),
    description: optStr(form, "description"),
    cover_url: optStr(form, "cover_url"),
    price_vnd: int(form, "price") ?? 0,
    compare_price_vnd: int(form, "compare_price"),
    access_days: Math.min(int(form, "access_days") || MAX_ACCESS_DAYS, MAX_ACCESS_DAYS),
    gr_campaign_id: optStr(form, "gr_campaign_id"),
    position: int(form, "position") ?? 0,
    is_published: form.get("is_published") === "on",
    trial_featured: form.get("trial_featured") === "on",
    outcomes,
  };
  // Nhân viên không được sửa giá; cũng không được mở bán khóa đang 0đ (chưa có giá do chủ đặt)
  if (actor.role === "staff") {
    delete row.price_vnd;
    delete row.compare_price_vnd;
    const { data: cur } = await db.from("courses").select("price_vnd, is_published").eq("id", id).maybeSingle();
    if (cur && !cur.is_published && !cur.price_vnd) row.is_published = false;
  }
  const { error } = await db.from("courses").update(row).eq("id", id);
  if (error) throw new Error(error.message);
  refresh(id);
}

export async function deleteCourse(form: FormData) {
  await assertOwner("deleteCourse", form);
  await createAdminSupabase().from("courses").delete().eq("id", str(form, "id"));
  refresh();
  redirect("/admin/courses");
}

export async function addChapter(form: FormData) {
  await assertAdmin("addChapter", form);
  const courseId = str(form, "course_id");
  const db = createAdminSupabase();
  const { count } = await db.from("chapters").select("id", { count: "exact", head: true }).eq("course_id", courseId);
  await db.from("chapters").insert({ course_id: courseId, title: str(form, "title") || "Chương mới", position: (count ?? 0) + 1 });
  refresh(courseId);
}

export async function updateChapter(form: FormData) {
  await assertAdmin("updateChapter", form);
  await createAdminSupabase()
    .from("chapters")
    .update({ title: str(form, "title"), position: int(form, "position") ?? 0 })
    .eq("id", str(form, "id"));
  refresh(str(form, "course_id"));
}

export async function deleteChapter(form: FormData) {
  await assertOwner("deleteChapter", form);
  await createAdminSupabase().from("chapters").delete().eq("id", str(form, "id"));
  refresh(str(form, "course_id"));
}

export async function addLesson(form: FormData) {
  await assertAdmin("addLesson", form);
  const courseId = str(form, "course_id");
  const chapterId = str(form, "chapter_id");
  const db = createAdminSupabase();
  const { count } = await db.from("lessons").select("id", { count: "exact", head: true }).eq("chapter_id", chapterId);
  await db.from("lessons").insert({
    course_id: courseId,
    chapter_id: chapterId,
    title: str(form, "title") || "Bài mới",
    position: (count ?? 0) + 1,
  });
  refresh(courseId);
}

export async function updateLesson(form: FormData) {
  await assertAdmin("updateLesson", form);
  const courseId = str(form, "course_id");
  const lessonId = str(form, "id");
  const db = createAdminSupabase();
  await db
    .from("lessons")
    .update({
      title: str(form, "title"),
      position: int(form, "position") ?? 0,
      bunny_video_id: optStr(form, "bunny_video_id"),
      youtube_id: youtubeId(str(form, "youtube_id")),
      duration_seconds: parseDuration(str(form, "duration")),
      is_free_preview: form.get("is_free_preview") === "on",
      content: optStr(form, "content"),
    })
    .eq("id", lessonId);

  // Tài liệu: mỗi dòng "Tên tài liệu | https://link"
  const resources = str(form, "resources")
    .split("\n")
    .map((line) => line.split("|").map((s) => s.trim()))
    .filter(([label, href]) => label && href)
    .map(([label, href], i) => ({ lesson_id: lessonId, label, href, position: i }));
  await db.from("lesson_resources").delete().eq("lesson_id", lessonId);
  if (resources.length) await db.from("lesson_resources").insert(resources);

  refresh(courseId);
}

export async function deleteLesson(form: FormData) {
  await assertOwner("deleteLesson", form);
  await createAdminSupabase().from("lessons").delete().eq("id", str(form, "id"));
  refresh(str(form, "course_id"));
}

/** Tải ảnh bìa khóa học từ máy lên kho ảnh công khai (Supabase Storage, bucket social-media/courses/) — trả link ảnh */
export async function uploadCourseCover(form: FormData): Promise<{ url?: string; error?: string }> {
  await assertAdmin("uploadCourseCover", form);
  const courseId = str(form, "course_id");
  const f = form.get("file");
  if (!(f instanceof File) || f.size === 0) return { error: "Chưa chọn ảnh" };
  if (!f.type.startsWith("image/")) return { error: "Chỉ nhận file ảnh (jpg, png, webp)" };
  if (f.size > 4_500_000) return { error: "Ảnh quá 4,5MB — chọn ảnh nhỏ hơn" };
  const ext = f.type === "image/png" ? "png" : f.type === "image/webp" ? "webp" : "jpg";
  const path = `courses/${courseId || "chung"}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const db = createAdminSupabase();
  const { error } = await db.storage.from("social-media").upload(path, f, { contentType: f.type, upsert: false });
  if (error) return { error: "Không tải được ảnh: " + error.message };
  return { url: db.storage.from("social-media").getPublicUrl(path).data.publicUrl };
}
