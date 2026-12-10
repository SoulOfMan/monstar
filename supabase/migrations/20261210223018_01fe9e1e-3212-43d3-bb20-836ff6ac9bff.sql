UPDATE public.site_settings SET value = 'Average {average} out of 5 · Ratings: {count}'
WHERE key = 'downloads_rating_summary' AND value = '{average} out of 5 from {count} ratings';