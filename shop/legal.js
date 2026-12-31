// Terms and privacy policy. DRAFT until Chung Ha approves the text. Company details: Companies House, checked 2026-12-31.
const CO='TYG Trading Ltd', CONO='SC613560', COAD='53 Crow Road, Glasgow, Scotland, G11 7SH';
const MAIL='<a href="mailto:hello@imartoriental.uk">hello@imartoriental.uk</a>';
const LEGAL={
terms:[['Terms','条款与细则'],(c)=>[
`<h2>Who we are</h2><p>iMart Oriental is run by ${CO}, registered in Scotland, company number ${CONO}, registered address ${COAD}. Email: ${MAIL}.</p>
<h2>Ordering</h2><p>When you order online we reserve the items for you and pack them. You buy them when you pay in store, so nothing is charged online and you can change your mind before you pay.</p><p>The minimum order is ${c.min}. We may turn down an order, for example if we think it is a mistake or a price is clearly wrong. If so, we’ll email you.</p>
<h2>Prices</h2><p>Prices are in pounds and include VAT where it applies. You pay the price shown when you placed your order.</p>
<h2>Out of stock</h2><p>If an item is out of stock, we take it off your total and tell you in the “ready” email. You only pay for what we packed, even if that is below the minimum order. We don’t swap items for something else. If everything is out of stock, we cancel the order and email you.</p>
<h2>Collecting</h2><p>Collect from iMart Oriental West End, 53 Crow Road, Glasgow G11 7SH, at the time you chose and after you get our “ready” email. Bring your order number. We keep orders for ${c.hold} after your collection day, then cancel them at no cost to you.</p>
<h2>Cancelling</h2><p>You can cancel from the link in your confirmation email until we start packing. After that, please email us or call in to the store.</p>
<h2>Problems and refunds</h2><p>If something is faulty, out of date or not as described, bring it back with your receipt, or email us a photo. We’ll refund or replace it. For food safety, we can’t take back chilled, frozen or fresh food just because you changed your mind after leaving the store. None of this affects your legal rights.</p>
<h2>Allergies</h2><p>Ingredients and allergens are shown on each product page. Recipes can change, so always read the label on the pack. If you’re not sure, ask us before you pay.</p>
<h2>Law</h2><p>These terms are governed by Scots law. If you live elsewhere in the UK you can also use your local courts.</p>`,
`<h2>我们是谁</h2><p>iMart Oriental 由 ${CO} 经营，于苏格兰注册，公司编号 ${CONO}，注册地址 ${COAD}。电邮：${MAIL}。</p>
<h2>下单</h2><p>网上下单后，我们会为你预留并备好商品。到店付款时才算完成购买，网上不会收费，付款前可以改变主意。</p><p>最低消费为 ${c.min}。如订单明显有误或价格明显出错，我们可能不接受订单，并会以电邮通知你。</p>
<h2>价格</h2><p>价格以英镑计算，已包括适用的增值税。你会按下单时显示的价格付款。</p>
<h2>缺货</h2><p>如有缺货，我们会从总额中直接扣除，并在“可以取货”的电邮中说明。你只需支付已备好的商品，即使金额低于最低消费也可以取货。我们不会自行换成其他商品。如果全部缺货，我们会取消订单，并以电邮通知你。</p>
<h2>取货</h2><p>收到“可以取货”的电邮后，请按所选时间到 iMart 格大店（53 Crow Road, Glasgow G11 7SH）取货，并出示订单号码。取货日之后我们会多保留 ${c.hold}，逾期会取消订单，不收费用。</p>
<h2>取消订单</h2><p>开始备货前，可以用确认电邮内的链接取消。开始备货后，请电邮或到店联络我们。</p>
<h2>商品问题与退款</h2><p>如商品有问题、过期或与描述不符，请带同收据到店，或电邮照片给我们，我们会退款或更换。基于食品安全，冷藏、冷冻及新鲜食品离店后，不能只因改变主意而退货。以上不影响你的法定权利。</p>
<h2>过敏</h2><p>每个商品页会列出成分和过敏原。配方可能更改，食用前请务必阅读包装标签。如有疑问，请在付款前向我们查询。</p>
<h2>适用法律</h2><p>本条款受苏格兰法律管辖。如你居于英国其他地区，也可以向当地法院提出诉讼。</p>`]],
privacy:[['Privacy','隐私政策'],(c)=>[
`<p>This explains what we do with your details when you order online. ${CO} is responsible for them. Questions? Email ${MAIL}.</p>
<h2>What we collect</h2><p>Your name, phone number, email address, what you ordered and when you’ll collect. To stop misuse, we also keep a scrambled form of your internet address for up to a day. We don’t collect card details.</p>
<h2>Why</h2><ul><li>To pack your order, contact you about it and hand it over. We need this to provide what you asked for (contract).</li><li>To keep the shop safe and fix problems (our legitimate interests).</li></ul><p>Without your name, phone and email we can’t take an online order. We don’t use your details for marketing.</p>
<h2>Who sees them</h2><p>iMart staff who handle orders, and the companies that run our website and email: Cloudflare (website), Resend (order emails) and Google (our inbox, if you write to us). They may handle data outside the UK, including in the United States, with legal safeguards in place. We never sell your details.</p>
<h2>How long</h2><p>We erase your name, phone and email ${c.keep} days after your order is finished. We may keep the list of items and totals, without your details.</p>
<h2>On your device</h2><p>We store your basket, language choice and links to your recent orders in your browser so the shop works. We don’t use advertising or tracking cookies.</p>
<h2>Your rights</h2><p>You can ask to see, correct, delete or move your details, or ask us to limit or stop using them. Email us and we’ll reply within one month. If you’re unhappy with how we’ve used your details, email us and we’ll confirm we’ve got your complaint within 30 days, look into it and tell you the outcome. You can also complain to the Information Commissioner’s Office at <a href="https://ico.org.uk/make-a-complaint/">ico.org.uk</a>.</p>`,
`<p>本政策说明你在网上下单时，我们如何处理你的资料。负责机构为 ${CO}。如有疑问，请电邮 ${MAIL}。</p>
<h2>收集哪些资料</h2><p>姓名、电话、电邮、所订商品和取货时间。为防止滥用，我们会保留经加密处理的网络地址，最多一天。我们不会收集银行卡资料。</p>
<h2>用途</h2><ul><li>备货、就订单联络你和交货，这是提供服务所必需的（合约）。</li><li>保障网店安全和处理问题（正当利益）。</li></ul><p>没有姓名、电话和电邮，我们无法接受网上订单。我们不会把资料用于推广。</p>
<h2>谁会看到</h2><p>处理订单的 iMart 员工，以及为我们运作网站和电邮的公司：Cloudflare（网站）、Resend（订单电邮）和 Google（你来信时的收件箱）。它们可能在英国以外（包括美国）处理资料，并受法律保障措施约束。我们绝不出售你的资料。</p>
<h2>保留多久</h2><p>订单完成 ${c.keep} 天后，我们会删除你的姓名、电话和电邮。商品清单和金额可能会保留，但不包含你的个人资料。</p>
<h2>你的装置</h2><p>我们会在浏览器内储存购物篮、语言选择和最近订单的链接，让网店正常运作。我们不使用广告或追踪 cookies。</p>
<h2>你的权利</h2><p>你可以要求查阅、更正、删除或转移资料，或要求限制或停止使用。请电邮我们，我们会在一个月内回复。如不满意我们处理资料的方式，请电邮投诉，我们会在 30 天内确认收到，跟进后告诉你结果。你也可以向英国信息专员办公室（ICO）投诉：<a href="https://ico.org.uk/make-a-complaint/">ico.org.uk</a>。</p>`]]};
function legal(k){
  const [h,f]=LEGAL[k],i=S.info||{},hold=i.holdDays??1,body=f({min:gbp(cfg.collectMin),hold:t(`${hold} day${hold===1?'':'s'}`,`${hold} 天`),keep:i.keepDays||90});
  return `<div class="w legal">${crumb([[t(...h)]])}<div class="lh"><h1>${t(...h)}</h1></div><p class="small">草稿：待 iMart 审阅。</p>${S.zh?body[1]:body[0]}</div>`;
}
