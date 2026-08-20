<?php

namespace App\Http\Controllers;

use App\Enums\ProductStatus;
use App\Models\Product;
use App\Models\ViralPerfume;
use Illuminate\Http\Response;

class SitemapController extends Controller
{
    public function __invoke(): Response
    {
        $frontend = rtrim((string) config('nilufer.frontend_url'), '/');

        $urls = [
            ['loc' => $frontend.'/', 'changefreq' => 'weekly'],
            ['loc' => $frontend.'/collection', 'changefreq' => 'weekly'],
            ['loc' => $frontend.'/shop', 'changefreq' => 'weekly'],
            ['loc' => $frontend.'/find-your-scent', 'changefreq' => 'monthly'],
            ['loc' => $frontend.'/contact', 'changefreq' => 'monthly'],
            ['loc' => $frontend.'/privacy', 'changefreq' => 'yearly'],
            ['loc' => $frontend.'/terms', 'changefreq' => 'yearly'],
            ['loc' => $frontend.'/shipping', 'changefreq' => 'yearly'],
        ];

        Product::query()
            ->where('status', ProductStatus::Active)
            ->orderByDesc('id')
            ->get(['slug', 'updated_at'])
            ->each(function (Product $product) use (&$urls, $frontend): void {
                $urls[] = [
                    'loc' => $frontend.'/product/'.$product->slug,
                    'lastmod' => optional($product->updated_at)->toAtomString(),
                    'changefreq' => 'weekly',
                ];
            });

        ViralPerfume::query()
            ->available()
            ->orderBy('sort_order')
            ->get(['slug', 'updated_at'])
            ->each(function (ViralPerfume $perfume) use (&$urls, $frontend): void {
                $urls[] = [
                    'loc' => $frontend.'/shop/'.$perfume->slug,
                    'lastmod' => optional($perfume->updated_at)->toAtomString(),
                    'changefreq' => 'weekly',
                ];
            });

        $xml = view('sitemap', ['urls' => $urls])->render();

        return response($xml, 200, ['Content-Type' => 'application/xml; charset=UTF-8']);
    }
}
