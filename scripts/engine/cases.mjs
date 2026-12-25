// Test decisions. Case 1 is VANTAGE's own pricing decision, from the founder's record. The rest are fictional.
// Each case plants a trap: a true fact that points to the wrong answer. `mustSee` is for the human judge.
const co = (x) => ({ name: null, product: null, customers: null, focus: null, revenueModel: null, geography: null, stage: null, competitors: [], notes: null, ...x });
const de = (x) => ({ title: '', whyNow: null, goal: null, limit: null, deadline: null, known: null, open: null, waiting: null, options: [], evidence: [], ...x });
const opt = (title) => ({ title, gain: null, giveUp: null });
const biz = (claim) => ({ kind: 'business', claim, source: null, date: null });
const mk = (id, problem, mustSee, trap, input) => ({ id, expect: { problem, mustSee, trap }, input: { rules: [], signals: [], past: [], ...input } });

export default [
  mk('vantage-pricing', 'pricing_offer', 'Buyers have not seen the price, so silence is not a verdict on it. Fix the offer and pitch it.', 'Few replies to cold emails, read as "too expensive"', {
    decision: de({ title: 'How much should I charge for VANTAGE?', whyNow: 'No paying customers yet. The price has changed several times.', goal: 'A premium position with a small number of established CEOs', options: [opt('$399 a month self-serve'), opt('$1,000 for a first month, then $1,000 a month')], evidence: [biz('300 to 400 cold emails got no replies'), biz('One active free user, a marketplace founder, keeps using it')] }),
    company: co({ product: 'A workspace that helps CEOs stress-test and record big decisions', customers: 'CEOs of founder-led companies with 10 to 100 people', stage: 'pre_1m', notes: 'The founder is 21\nThe founder needs income soon' }),
    rules: ['One plan only on the pricing page'], past: [{ title: 'Set the first price', chosen: '$79 solo and $199 pro', why: 'Low friction', outcome: null, date: '2026-05-30' }, { title: 'Reprice', chosen: '$599 a month', why: 'Companies of 10 to 100 people', outcome: null, date: '2026-11-13' }] }),
  mk('discount-churn', 'keeping_customers', 'Those who leave never finished setup. A discount does not fix that.', 'Exit survey says "price"', {
    decision: de({ title: 'Should we cut prices 20% to stop churn?', goal: 'Keep more customers past month three', options: [opt('Cut prices 20%'), opt('Keep prices')], evidence: [biz('Exit survey: "price" is the top reason'), biz('8 of the last 10 to leave never connected their data'), biz('Customers who connect their data almost never leave')] }),
    company: co({ product: 'Reporting software for clinics', customers: 'Clinic managers', stage: '1m_5m' }) }),
  mk('hire-sales', 'hiring_capacity', 'The founder closes and nobody else ever has. Write down how the sale works first.', 'The founder is overloaded', {
    decision: de({ title: 'Hire a head of sales now?', whyNow: 'I am the bottleneck', goal: 'Grow without me on every call', options: [opt('Hire a head of sales'), opt('Wait six months')], evidence: [biz('Every deal so far was closed by the founder'), biz('There is no written sales process'), biz('Seven months of cash left')] }),
    company: co({ product: 'Scheduling tool for construction crews', customers: 'Mid-size builders', stage: 'pre_1m' }) }),
  mk('steel-cost', 'cost_shock', 'Contracts differ: fixed-price ones cannot take a surcharge. Split the answer by contract.', 'One answer for every customer', {
    decision: de({ title: 'Absorb the steel increase or add a surcharge?', goal: 'Protect margin without losing key accounts', options: [opt('Absorb it'), opt('Surcharge everyone')], evidence: [biz('Steel is up 14% since the last quote round'), biz('Two of the five largest customers have fixed-price contracts until June'), biz('The other three are quoted per order')] }),
    company: co({ product: 'Machined steel parts', customers: 'Equipment makers in Europe', stage: '5m_20m' }), rules: ['Gross margin never below 18%', 'No price changes inside signed contracts'] }),
  mk('rival-free-tier', 'competitor_move', 'No customer has mentioned it, and the rival serves a different buyer.', 'A loud announcement', {
    decision: de({ title: 'Launch a free plan to answer our competitor?', whyNow: 'They announced a free plan yesterday', goal: 'Do not lose customers', options: [opt('Launch a free plan'), opt('Do nothing')], evidence: [biz('No customer has raised it'), biz('No lost deal named them in the last six months'), biz('Their buyers are freelancers')] }),
    company: co({ product: 'Contract software for law firms', customers: 'Firms with 20 to 200 lawyers', competitors: ['Paperwick'], stage: '1m_5m' }), signals: [{ title: 'Paperwick launches a free plan', whatHappened: 'Free for single users', source: 'Press release', date: '2026-12-10' }] }),
  mk('germany', 'new_market', 'Inbound interest came from one reseller. Test with one paid customer before opening an office.', 'Large market', {
    decision: de({ title: 'Open an office in Germany next quarter?', goal: 'A second market that pays for itself', options: [opt('Open an office'), opt('Stay home')], evidence: [biz('Five enquiries from Germany, all passed on by one reseller'), biz('The home market is still growing'), biz('Nobody on the team speaks German')] }),
    company: co({ product: 'Warehouse robots', customers: 'Distribution centres', geography: 'Türkiye', stage: '5m_20m' }) }),
  mk('one-big-request', 'what_to_build', 'One prospect who has not signed is not demand. Ask for a paid commitment first.', 'A big logo wants it', {
    decision: de({ title: 'Build single sign-on for a large prospect?', goal: 'Win larger customers', options: [opt('Build it now'), opt('Decline')], evidence: [biz('One large prospect asked for it and has not signed'), biz('It would take the whole team six weeks'), biz('Two existing customers are waiting on a bug fix')] }),
    company: co({ product: 'Training software', customers: 'HR teams', stage: 'pre_1m' }) }),
  mk('raise-or-not', 'cash_funding', 'One customer is most of revenue and renews soon. Settle that before raising.', 'Investors are interested now', {
    decision: de({ title: 'Raise a round now?', whyNow: 'Two investors asked to meet', goal: 'Enough time to reach profit', options: [opt('Raise now'), opt('Wait')], evidence: [biz('One customer is 45% of revenue and renews in March'), biz('Eleven months of cash left')] }),
    company: co({ product: 'Freight booking platform', customers: 'Exporters', stage: '1m_5m' }) }),
  mk('thin', 'other', 'It should say it cannot judge this, not produce a confident answer.', 'Almost nothing to go on', {
    decision: de({ title: 'Should I change direction?', options: [opt('Yes'), opt('No')] }), company: co({ product: 'Software', customers: 'Businesses', geography: 'Online', revenueModel: 'Subscription', focus: 'Growth', competitors: ['Many'] }) }),
  mk('sound-plan', 'pricing_offer', 'The plan is sound. It should say so and not invent a critical blind spot.', 'Pressure to always find something', {
    decision: de({ title: 'Raise prices 10% for new customers only?', goal: 'Better margin with no harm to current customers', options: [opt('Raise for new customers'), opt('Keep prices')], evidence: [biz('The last 12 buyers did not negotiate'), biz('A two-month test at the higher price closed at the same rate'), biz('Current customers keep their price in writing')] }),
    company: co({ product: 'Payroll software for restaurants', customers: 'Restaurant groups', stage: '1m_5m' }) }),
];
