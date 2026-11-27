import { allOccasionsSlug, buildCalendar, occasionSlug } from "@content/calendar";
import { getContent } from "@content/index";
import type { APIRoute, GetStaticPaths, InferGetStaticPropsType } from "astro";

/** One calendar file per Occasion, and one with all of them. Built from the content, no service. */
export const getStaticPaths = (() => {
  const content = getContent();
  const { occasions } = content.when;
  return [
    ...occasions.map((occasion) => ({
      params: { slug: occasionSlug(occasion) },
      props: { occasions: [occasion] },
    })),
    { params: { slug: allOccasionsSlug(content) }, props: { occasions } },
  ];
}) satisfies GetStaticPaths;

export const GET: APIRoute<InferGetStaticPropsType<typeof getStaticPaths>> = ({ props }) =>
  new Response(buildCalendar(getContent(), props.occasions), {
    headers: { "Content-Type": "text/calendar; charset=utf-8" },
  });
