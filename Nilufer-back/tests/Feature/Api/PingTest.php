<?php

namespace Tests\Feature\Api;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PingTest extends TestCase
{
    use RefreshDatabase;

    public function test_ping_returns_ok(): void
    {
        $response = $this->getJson('/api/v1/ping');

        $response->assertOk()
            ->assertJson([
                'status' => 'ok',
            ])
            ->assertJsonMissingPath('database');
    }

    public function test_sitemap_is_xml(): void
    {
        $this->get('/sitemap.xml')
            ->assertOk()
            ->assertHeader('Content-Type', 'application/xml; charset=UTF-8');
    }
}
