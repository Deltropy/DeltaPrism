import type { EditorialPost } from './posts'

export const retrospective: EditorialPost = {
  slug: 'deltaprism-from-0-1-to-0-2',
  category: 'product',
  publishedAt: '2026-12-23',
  readingMinutes: 6,
  author: 'wwj',
  featured: true,
  tags: ['DeltaPrism', 'Console', 'MCP'],
  accentHue: 220,
  cover: '/promo/deltaprism/deltaprism-poster-console-16x9.png',
  title: {
    zh: '用自己做的后台写这篇文章，才知道哪里别扭｜DeltaPrism v0.1.x 到 v0.2.x',
    en: 'What writing this post taught us about DeltaPrism, from v0.1.x to v0.2.x',
  },
  excerpt: {
    zh: '给文章换张封面，改一行跑不通的命令，再把首页那扇做了很久的门收起来。这几件小事，刚好能讲清楚 DeltaPrism 这两个版本在忙什么。',
    en: 'A second poster, a broken command and a homepage we reluctantly put away. Three small editorial decisions tell the story of the first two releases of DeltaPrism.',
  },
  sections: [
    {
      heading: { zh: '先说个有点尴尬的事', en: 'An awkward place to start' },
      paragraphs: {
        zh: [
          '这篇文章的第一版，写到后台编辑器时有这么一句话：“左侧写 Markdown，右侧对照预览，按 ⌘S 保存草稿。”',
          '读起来挺顺的。真打开后台，把这段话放进去，就会发现屏幕上有两份一模一样的文章。左边一份，右边一份。再往右，还有一列让你填网址、分类、标签和发布时间。算上最左边的导航，在一台笔记本上写个稍长一点的中文标题，很容易就折成两三行。',
          '偏偏这篇文章还要放两张横图。在半栏里看着挺合适，等发到资讯页，图片铺满正文，下面那段话已经在下一屏了。为了知道读者究竟会看到什么，最后还是得打开文章页看一遍。',
          '所以，写到第二版时，我们先把编辑器改了。这句话也就没法照原样留在稿子里了。',
        ],
        en: [
          'An early draft of this post had a perfectly serviceable line about the editor. “Write Markdown on the left, check the preview on the right and press ⌘S to save a draft.”',
          'Then we put the draft into the editor. There was the article, twice. To the right of both copies sat a column for the slug, category, tags and publication date. Add the navigation on the far left and a Chinese headline could easily take three lines on a laptop.',
          'We also had two wide posters to place. In a narrow preview the picture and the next paragraph looked fine together. On the article page the picture filled the column and pushed the paragraph below the fold. We ended up opening the live page anyway.',
          'By the second draft we had changed the editor. That first line had to go.',
        ],
      },
    },
    {
      heading: { zh: '最早，我们只是想把官网换掉', en: 'We started with a website to replace' },
      paragraphs: {
        zh: [
          'Deltropy 以前的官网是一组 HTML 页面。产品少的时候，这样挺好。打开文件，改两行字，推上去，完事。后来有了 DeltaRAG Studio、命令行工具、开发文档和一批实验报告。同一个项目的介绍，首页有一段，产品页有一段，导航展开以后还藏着一句。改完中文，别忘了英文。',
          '更麻烦的是实验报告。比如我们讨论“文档改版以后，引用还找得到吗”，正文里要引一张表、一段公式，顺手还会提到上一次实验。写的时候这些东西都在笔记目录里，到了官网，却得再想一遍图片该传到哪儿、上一篇到底用了什么网址。',
          '12 月 18 日发布的 v0.1.0 把旧站换成了 Next.js、Payload 和 PostgreSQL。那一版最显眼的东西是深海里的门。往下滚动，门打开，露出后面的资讯。可要是让我挑一个以后每次发文都用得上的功能，我会选把笔记和附件一起导进来。',
          '![DeltaPrism 的官网、产品页与内容后台](/promo/deltaprism/deltaprism-poster-hero-16x9.png)',
          '这张图放在这里也有个小插曲。两张宣传图的尺寸一样，一张能看见官网，另一张全是后台窗口。最初只挑了一张做封面。后来想想，讲 v0.1.x 的时候，还是应该让大家看一眼那时最想做好的东西。',
        ],
        en: [
          'The old Deltropy site was a set of HTML pages. With a couple of products that was lovely. Open a file, change two lines, push. Then came DeltaRAG Studio, a CLI, developer guides and a stack of experiment reports. A single product description lived on the homepage, on its own page and in a line tucked inside the navigation. After changing the Chinese copy, remember the English.',
          'The reports were trickier. A piece about citations moving between document revisions might need a table, an equation and a reference to an earlier experiment. All of that was already in the notes folder. Publishing meant figuring out where to upload the images and what URL we had given the previous report.',
          'On December 18, v0.1.0 replaced the old site with Next.js, Payload and PostgreSQL. The underwater door got the attention. Scroll down, watch it open, read the news behind it. If I could pick one thing from that release to keep for every article, though, I would take the ability to import notes and attachments together.',
          '![The DeltaPrism website, product pages and publishing tools](/promo/deltaprism/deltaprism-poster-hero-16x9.png)',
          'We had two posters of exactly the same size. One showed the public site, the other a spread of Console windows. We originally chose just one for the cover. It seemed a shame to talk about the early releases without showing the site we were trying to build.',
        ],
      },
    },
    {
      heading: { zh: '一篇旧文章，怎么知道后来又发生了什么？', en: 'How does an old article find out what happened next?' },
      paragraphs: {
        zh: [
          '有一件事，写文章的人和看文章的人经常是反着来的。我们先写第一篇，再写第二篇，到了第三篇，当然知道前两篇放在哪儿。读者从搜索进来，很可能先点开的是半个月前那篇。看到结尾，实验还悬着，谁来告诉他后来有结果了？',
          '最笨也最可靠的办法，是每发一篇新稿，就回去给旧稿末尾补一句“后续见这里”。只有三篇的时候还行。一份实验结果要是被五篇文章引用，光是想起那五篇的标题就得花点时间。',
          'v0.1.5 加了反向链接。新文章里提到旧报告，旧报告旁边就能看到谁引用了它，还能读到引用附近的几句话。这几句话很重要。同一份报告，有人拿它说明一次改进，也有人专门讨论它在哪些样本上失效。只列两个标题，读者还得各点进去猜。',
          '这一版也接入了模型上下文协议（MCP）。后来工具越加越多，到了 v0.2.0 有 55 个。这个数挺适合写在发布日志里。落到一篇具体的稿子上，我更关心的是，Agent 能不能先把要改的地方列出来，让我看过，再动已经上线的内容。',
        ],
        en: [
          'Writers and readers often travel in opposite directions. We wrote part one, then part two. By part three we knew exactly where the earlier pieces lived. Someone coming from search might land on a report written two weeks earlier, just as the experiment was getting interesting. How would they know we had an answer?',
          'The reliable solution is to go back and add a sentence to every earlier piece. That works with three posts. Once five articles cite the same result, remembering their titles is a job of its own.',
          'In v0.1.5 we added backlinks. A new article can cite an old report and the report will show who cited it, along with a few words from the passage. Those words matter. One author might cite a result to explain an improvement. Another might discuss the samples where it failed.',
          'That release also added the Model Context Protocol (MCP). By v0.2.0 the tool count had reached 55. For a live site, the question I care about is smaller. Can an agent show me the proposed changes before touching the page readers see?',
        ],
      },
    },
    {
      heading: { zh: '那扇门怎么办？', en: 'What about the door?' },
      paragraphs: {
        zh: [
          '我们花了不少心思做开门动画。门开得太早，字还没读完；开得太晚，手指已经划了两次，页面好像没反应。还得试试往回滚、在手机上滚、在 Safari 里滚。做完这些，当然舍不得拿掉。',
          '可是如果你今天来官网，只想找 DeltaRAG 的安装命令，明天又来查一次，第三天还要来一次，那扇门每次都得开。第一次看的时候是惊喜，到了第三次，大概就想问一句，能不能让我直接点产品名？',
          'v0.1.9 给首页加了简约平铺。现在 Deltropy 预设默认用这一版，打开就能看到产品。喜欢原来那扇门的，可以去看[经典首页](/?homeStyle=classic)。两套首页共用同一份产品资料，切一次样式，用不着再录一遍。',
          '同一版还解决了另一个问题。像 Argus 那样的产品页，有自己的动画和交互，编辑一段文字和换掉整段演示是两码事。现在可以把新页面单独传上去，拿预览地址在手机上试一遍，约好时间再切换。真有问题，就把这个产品页切回去。隔壁刚发的文章不用跟着退回昨天。',
        ],
        en: [
          'We spent a fair amount of time getting the door to open at the right moment. Too early and you were still reading. Too late and you had swiped twice with nothing to show for it. Then came scrolling backwards, scrolling on a phone and scrolling in Safari. After all that, we were attached to the door.',
          'But imagine visiting for the DeltaRAG installation command today, coming back tomorrow and needing it again on Friday. The first opening is a surprise. By Friday you probably just want to click the product name.',
          'The tiled homepage arrived in v0.1.9. It is now the default for the Deltropy preset. The [classic homepage](/?homeStyle=classic) is still there. Both read the same product catalog, so changing the layout requires no retyping.',
          'Argus brought a different problem. Fixing a sentence and replacing an interactive demo are very different jobs. In the same release we added independent landing page builds. We can upload a page, try the preview on a phone and schedule the switch. If the demo breaks, we can roll back that page without rolling back a freshly published article.',
        ],
      },
    },
    {
      heading: { zh: '到了 v0.2.x，我们开始计较要点几下鼠标', en: 'In v0.2.x we started counting clicks' },
      paragraphs: {
        zh: [
          '12 月 22 日，v0.2.0 带来了 Console。要查一条记录的历史版本，依然可以打开 Payload 表单。只是写稿的时候，我不太想先弄明白“文章”和“媒体”分别属于哪个集合。我想把图拖进去，看看放在这段上面好，还是下面好。',
          '这也解释了开头那两份一模一样的正文。第一版 Console 已经能写、能预览、能发。等我们真拿它写长文，才发现最缺的恰好是一块足够宽、能让人安安静静写字的地方。',
          '这次我们把 DeltaRAG Studio 里用来写文档的编辑器搬了过来。选中几个字就能加粗，点目录能跳到小标题。要改公式或检查图表源码，就切到 Markdown，改完再切回来。分类、标签、定时发布这些选项，等快写完了再打开“发布设置”。',
          '写完也不一定要发一篇长文。比如这两天整理 CLI 示例，我们在空目录里放了一个 docs/lease.md，同步以后去查它的历史。照着文件路径输入 docs/lease.md，得到一句“找不到文档”。去掉 docs/ 就好了，因为同步时已经把它当作根目录。这个坑，贴一条动态，附上正确命令，两行就讲完了。',
          '反过来，要把“为什么同一份合同，三个月后查出来的付款期限不一样”讲明白，可能得写好几篇。现在可以把它们排成一个系列。读者从中间点进来，也知道从哪里开始补。',
        ],
        en: [
          'Console arrived on December 22 with v0.2.0. Payload forms are still useful for inspecting a record’s history. When I am writing, I would rather drop in an image and decide whether it belongs above or below a paragraph than think about which collection stores it.',
          'That brings us back to the two copies of this article. The first Console could already write, preview and publish. It took a long draft to notice how little room we had left for writing.',
          'In the latest changes we brought over the document editor from DeltaRAG Studio. Select a phrase to make it bold, or use the outline to jump to a heading. Switch to Markdown to adjust an equation or inspect a diagram. Categories, tags and scheduling wait in publishing settings until the draft is ready.',
          'Sometimes two lines will do. While checking the CLI example we synced a folder containing docs/lease.md. Asking for the history of docs/lease.md returned “not found”. Dropping docs/ fixed it because sync had already treated that directory as the root. A short Moment with the working command is plenty for that fix.',
          'Explaining why a contract gives you a different payment deadline three months later could take several articles. We can now arrange them as a series so that someone arriving halfway through knows where to start.',
        ],
      },
    },
  ],
}

export const retrospectiveEnd = {
  heading: { zh: '最后，还有一个框没勾', en: 'One box we left unchecked' },
  body: {
    zh: '这篇文章改了标题，换过排版，又加了一张图。每改一次，我们都想立刻保存。要是每点一次发布，读者就收到一封邮件，等你读到这里，收件箱里可能已经攒齐好几版了。\n\n所以，“通知订阅者”得单独勾选，而且只在首次立即发布时生效。改错字、换图片、补链接，都不会再寄一次。定时上线的文章也不会到了时间自动补发。\n\n这一次，我们把那个框留空了。要是你从首页点进来，顺利读到了这里，顺手再点一下[版本记录](/changelog?product=deltaprism)，这趟发布就算走完了。',
    en: 'We changed the headline, revised the layout and added a second picture. Each edit deserved a save. If every click on Publish triggered an email, you might have collected several editions by now.\n\nSubscriber notification requires a separate check on the first immediate publication. Corrections, replacement images and added links do not send another message. Scheduled posts do not send a delayed notification either.\n\nWe left that box unchecked this time. If you found this piece on the homepage, made it this far and can open the [release history](/changelog?product=deltaprism), the whole trip worked.',
  },
  links: [
    {slug:'introducing-deltropy-and-deltaprism',zh:'Deltropy 与 DeltaPrism 的起点',en:'Introducing Deltropy and DeltaPrism'},
    {slug:'deltarag-studio-and-cli',zh:'DeltaRAG Studio 与 CLI 的产品分工',en:'DeltaRAG Studio and CLI'},
    {slug:'citation-drift-across-revisions',zh:'文档修订后，引用去了哪里？',en:'Citation drift across revisions'},
    {slug:'point-in-time-retrieval-snapshots',zh:'如何回查历史版本',en:'Retrieval at a point in time'},
  ],
}
