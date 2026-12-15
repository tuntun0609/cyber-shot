import { createFileRoute } from '@tanstack/react-router'
import { AnalyticsPreferences } from '@/components/site/site-analytics'
import { SiteFooter } from '@/components/site/site-footer'
import { SiteHeader } from '@/components/site/site-header'
import { canonicalLinks, SITE_DOMAIN } from '@/lib/canonical'
import { useLocale } from '@/lib/i18n/use-locale'
import { pageMeta, SITE_NAME } from '@/lib/site'
import * as m from '@/paraglide/messages'

export const Route = createFileRoute('/privacy')({
  component: PrivacyPage,
  head: () => ({
    links: canonicalLinks('privacy'),
    meta: pageMeta(
      m.site_footer_privacy_policy(),
      m.privacy_how_handles_accounts_google_sign_in_access({
        v0: String(SITE_NAME),
      })
    ),
  }),
})

function PrivacyPage() {
  useLocale()
  return (
    <>
      <SiteHeader />
      <main className='mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16'>
        <header className='mb-10 space-y-3'>
          <p className='text-muted-foreground text-sm'>{SITE_NAME}</p>
          <h1 className='text-3xl font-semibold tracking-tight sm:text-4xl'>
            {m.site_footer_privacy_policy()}
          </h1>
          <p className='text-muted-foreground text-sm'>
            {m.privacy_last_updated()}
            <time dateTime='2026-12-15'>{m.privacy_revision_date()}</time>
          </p>
        </header>
        <article className='text-muted-foreground [&_h2]:text-foreground space-y-8 text-sm leading-7 sm:text-base [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mb-3 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:pl-1 [&_p+p]:mt-3 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5'>
          <p>
            {m.privacy_intro({ site: SITE_NAME, domain: SITE_DOMAIN })}{' '}
            <a href='mailto:tun.nozomi@gmail.com'>tun.nozomi@gmail.com</a>。
          </p>

          <section aria-labelledby='privacy-data'>
            <h2 id='privacy-data'>{m.privacy_1_information_we_process()}</h2>
            <ul>
              <li>{m.privacy_accounts_and_sign_in_clerk_processes_your_()}</li>
              <li>{m.privacy_likes_we_store_your_account_id_resource_id()}</li>
              <li>{m.privacy_access_and_security_hosting_and_authentica()}</li>
              <li>{m.privacy_images_selected_dropped_or_pasted_into_col()}</li>
              <li>{m.privacy_admins_can_upload_images_and_enter_resourc()}</li>
            </ul>
            <p>{m.privacy_no_account_is_needed_to_browse_public_reso()}</p>
          </section>

          <section aria-labelledby='privacy-google'>
            <h2 id='privacy-google'>{m.privacy_2_google_sign_in_data()}</h2>
            <p>{m.privacy_if_you_choose_google_sign_in_google_provid()}</p>
            <p>
              {m.privacy_google_sign_in_data_is_used_solely_for_acc()}{' '}
              <a href='https://developers.google.com/terms/api-services-user-data-policy'>
                {m.privacy_google_api_services_user_data_policy()}
              </a>
              {m.privacy_including_its_limited_use_requirements()}
            </p>
          </section>

          <section aria-labelledby='privacy-storage'>
            <h2 id='privacy-storage'>
              {m.privacy_3_cookies_and_browser_storage()}
            </h2>
            <p>{m.privacy_clerk_uses_cookies_to_maintain_sessions_au()}</p>
            <p>{m.privacy_by_default_we_use_google_analytics_4_cooki()}</p>
            <AnalyticsPreferences />
          </section>

          <section aria-labelledby='privacy-providers'>
            <h2 id='privacy-providers'>{m.privacy_4_third_party_services()}</h2>
            <p>{m.privacy_we_use_the_following_services()}</p>
            <ul>
              <li>
                {m.privacy_clerk_accounts_sessions_and_authentication()}{' '}
                <a href='https://clerk.com/legal/privacy-policy'>
                  {m.privacy_clerk_privacy_policy()}
                </a>
                。
              </li>
              <li>
                {m.privacy_google_optional_sign_in_plus_google_fonts_()}{' '}
                <a href='https://policies.google.com/privacy'>
                  {m.privacy_google_privacy_policy()}
                </a>
                。
              </li>
              <li>
                {m.privacy_umami_cloud()}{' '}
                <a href='https://umami.is/privacy'>
                  {m.privacy_umami_policy()}
                </a>
                。
              </li>
              <li>
                {m.privacy_cloudflare_hosting_delivery_security_logs_()}{' '}
                <a href='https://www.cloudflare.com/privacypolicy/'>
                  {m.privacy_cloudflare_privacy_policy()}
                </a>
                。
              </li>
            </ul>
            <p>{m.privacy_these_providers_may_process_data_outside_y()}</p>
          </section>

          <section aria-labelledby='privacy-retention'>
            <h2 id='privacy-retention'>
              {m.privacy_5_retention_and_security()}
            </h2>
            <p>{m.privacy_account_data_is_used_while_your_account_ex()}</p>
            <p>{m.privacy_we_use_https_server_side_authentication_an()}</p>
          </section>

          <section aria-labelledby='privacy-rights'>
            <h2 id='privacy-rights'>
              {m.privacy_6_access_correction_revocation_and_deletio()}
            </h2>
            <p>
              {m.privacy_use_account_settings_to_view_or_edit_profi()}{' '}
              <a href='mailto:tun.nozomi@gmail.com'>tun.nozomi@gmail.com</a>{' '}
              {m.privacy_to_request_access_correction_or_deletion_o()}
            </p>
            <p>
              {m.privacy_you_can_also_use()}{' '}
              <a href='https://myaccount.google.com/connections'>
                {m.privacy_google_account_connections()}
              </a>
              {m.privacy_to_revoke_authorization_this_does_not_dele()}
            </p>
          </section>

          <section aria-labelledby='privacy-updates'>
            <h2 id='privacy-updates'>{m.privacy_7_policy_updates()}</h2>
            <p>{m.privacy_we_update_this_page_and_its_revision_date_()}</p>
          </section>
        </article>
      </main>
      <SiteFooter />
    </>
  )
}
