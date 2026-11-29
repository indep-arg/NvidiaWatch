// Latest drivers first: what the newest Game Ready fixed, what it still has,
// the newest Studio driver and the totals.
import { esc, longDate, channels, driverHref, bugItem, bugList, mark, statusNote, driverLinks, olderOpenNote } from '../ui.js';
import { renderChart, legendHTML } from '../chart.js';

const lib = window.NvidiaWatch;

function countsHTML(driver) {
    const statuses = driver.bugs.map(b => lib.bugStatus(b, driver.version));
    const n = s => statuses.filter(x => x === s).length;
    return `<ul class="counts">
        <li>${mark('fixed')} ${n('fixed')} fixed</li>
        <li>${mark('fixed-later')} ${n('fixed-later')} fixed later</li>
        <li>${mark('pending')} ${n('pending')} still open</li>
    </ul>`;
}

export function render(main, { drivers, listed, events, navigate }) {
    if (!drivers.length) {
        main.innerHTML = '<h1 class="page-title">No drivers yet</h1>';
        return '';
    }
    const latest = lib.latestDriver(listed, 'game-ready') || lib.latestDriver(listed);
    const studio = lib.latestDriver(listed, 'studio');
    const { fixed, known } = lib.driverBugs(latest);
    const stats = lib.summaryStats(drivers);
    // Every fix a driver shipped, including known issues of earlier drivers.
    const fixes = listed.reduce((n, d) => n + lib.driverBugs(d).fixed.length, 0);
    // Open bugs of earlier drivers that the latest driver's notes don't repeat.
    const olderOpen = lib.olderOpenCount(drivers, latest);
    const launch = lib.launchesByDriver(events).get(latest.version);
    const links = driverLinks(latest);
    const recent = [...listed].sort((a, b) => lib.compareVersions(b.version, a.version)).slice(0, 8);

    main.innerHTML = `
        <div class="two-col">
            <div>
                <h1 class="home-title"><span class="kicker">Newest Game Ready driver tracked</span> <a class="version-big" href="${driverHref(latest.version)}" data-nav translate="no">${esc(latest.version)}</a></h1>
                <p class="meta"><span>${longDate(latest.release_date)}</span><span>${esc(channels(latest))}</span>${latest.branch ? `<span>${esc(latest.branch)} branch</span>` : ''}${latest.build_branch ? `<span class="build">${esc(latest.build_branch)}</span>` : ''}${launch ? `<span class="flag">Launch driver for ${esc(launch.join(', '))}</span>` : ''}</p>
                ${links ? `<p class="meta spaced">${links}</p>` : ''}

                <section class="section" aria-labelledby="home-fixed">
                    <h2 class="section-title" id="home-fixed">Fixed in this driver <small>${fixed.length}</small></h2>
                    ${fixed.length ? bugList(fixed.map(b => bugItem(b, 'fixed', { sub: statusNote(b, latest.version) }))) : '<p class="empty">No fixes listed.</p>'}
                </section>
                <section class="section" aria-labelledby="home-known">
                    <h2 class="section-title" id="home-known">Known issues <small>${known.length}</small></h2>
                    ${known.length
                        ? bugList(known.map(b => bugItem(b, lib.bugStatus(b, latest.version), { sub: statusNote(b, latest.version) })))
                        : '<p class="empty">NVIDIA listed no known issues for this driver.</p>'}
                    ${olderOpenNote(olderOpen)}
                </section>
            </div>
            <aside aria-label="Overview">
                <div class="side-box">
                    <h2>All drivers so far</h2>
                    <p class="summary">${stats.drivers} drivers and ${stats.bugs} bugs logged. NVIDIA listed ${stats.known} of those bugs as known issues: ${stats.fixedLaterRate}% were fixed later and ${stats.pending} are still open.</p>
                    <p class="explain">Each bug counts once, however many drivers list it. Counting every fix each driver shipped, including known issues from earlier drivers, there are ${fixes} fixes.</p>
                </div>
                ${studio && studio.version !== latest.version ? `<div class="side-box">
                    <h2>Latest Studio driver</h2>
                    <p class="version-mid"><a href="${driverHref(studio.version)}" data-nav>${esc(studio.version)}</a></p>
                    <p class="meta tight"><span>${longDate(studio.release_date)}</span><span>${esc(channels(studio))}</span>${studio.branch ? `<span>${esc(studio.branch)} branch</span>` : ''}</p>
                    ${countsHTML(studio)}
                </div>` : ''}
            </aside>
        </div>

        <div class="lower">
            <section aria-labelledby="home-recent">
                <h2 class="section-title" id="home-recent">Recent drivers</h2>
                <table class="data-table">
                    <thead><tr><th scope="col">Version</th><th scope="col">Released</th><th scope="col" class="hide-narrow">Channel</th><th scope="col" class="num">Fixed</th><th scope="col" class="num">Known issues</th></tr></thead>
                    <tbody>${recent.map(d => {
                        const split = lib.driverBugs(d);
                        const open = split.known.filter(b => b.fixed_in === null).length;
                        return `<tr data-href="${driverHref(d.version)}"><td class="version"><a href="${driverHref(d.version)}" data-nav>${esc(d.version)}</a></td><td class="date">${longDate(d.release_date)}</td><td class="quiet hide-narrow">${esc(channels(d))}</td><td class="num">${split.fixed.length}</td><td class="num">${split.known.length}${open ? ` <span class="quiet">(${open} open)</span>` : ''}</td></tr>`;
                    }).join('')}</tbody>
                </table>
                <p class="count"><a href="?view=drivers" data-nav>All ${drivers.length} drivers</a></p>
            </section>
            <section aria-labelledby="home-chart">
                <h2 class="section-title" id="home-chart">Last 12 drivers</h2>
                <p class="explain">Each bar is one driver. Above the line are the known issues it shipped with, below it the bugs it fixed. A taller bar just means more of them, not a better or worse driver.</p>
                ${legendHTML()}
                <div id="home-chart-box"></div>
                <p class="count"><a href="?view=trends" data-nav>All trends</a></p>
            </section>
        </div>`;

    renderChart(main.querySelector('#home-chart-box'), lib.trendSeries(listed, 'recent').slice(-12), {
        height: 220,
        label: 'Known issues and fixes for the last 12 drivers',
        onSelect: version => navigate(driverHref(version)),
    });
    return '';
}
