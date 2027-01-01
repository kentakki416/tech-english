# M9-R4 で生成した 50 件の正解

直した後の 50 件から書き出した。「検証モデル」の答えは直す前の選択肢に対するもので、選択肢を直した 3 問のうち 2145 Q3・3656 Q3 では正解と食い違って見える（一覧の「G2 の結果」）。

## 問題 2165：Adding a ref to your component（206 語）

- React 公式ドキュメント（CC-BY-4.0）・Easy・https://github.com/reactjs/react.dev/blob/main/src/content/learn/referencing-values-with-refs.md

**Q1**（main_idea）What is the main purpose of a ref, according to this passage?
　この文章によると、ref の主な目的は何ですか。
- **A. It lets a component keep information without causing it to render again.**　（コンポーネントが、再レンダーを引き起こさずに情報を保持できるようにする。）
- B. It lets a component replace state with a plain object that React tracks closely.　（React が厳密に追跡するプレーンなオブジェクトで、コンポーネントが state を置き換えられるようにする。）
- C. It lets a component pass data to its child components through one-way data flow.　（単方向データフローを通じて、コンポーネントが子コンポーネントにデータを渡せるようにする。）
- D. It lets a component re-render automatically whenever a stored number changes.　（保存された数値が変わるたびに、コンポーネントが自動的に再レンダーされるようにする。）
- 正解 A（検証モデル A）
- 根拠（段落 1）：When you want a component to "remember" some information, but you don't want that information to trigger new renders, you can use a ref.
- 解説：段落 1 で、情報を「記憶」させたいが新たなレンダーは起こしたくないときに ref を使うと述べられています。子への受け渡しは単方向データフローの話で ref の目的ではなく、値の変更で自動的に再レンダーされるのは state の性質です。また ref は React が追跡しないため、「React が厳密に追跡する」という選択肢も誤りです。

**Q2**（detail）Which statement about `ref.current` is supported by the passage?
　この文章の内容と合致する `ref.current` についての記述はどれですか。
- A. It is a value that can be read but not written, and React tracks it closely.　（読み取りはできるが書き込みはできず、React が厳密に追跡する値である。）
- B. It is a value that is reset to its initial value after every re-render.　（再レンダーのたびに初期値にリセットされる値である。）
- C. It is a value that can be written only inside an event handler, not read during rendering.　（イベントハンドラ内でのみ書き込みができ、レンダー中には読み取れない値である。）
- **D. It is a value that can be read and written, and React does not track it.**　（読み書きができ、React が追跡しない値である。）
- 正解 D（検証モデル D）
- 根拠（段落 5）：This value is intentionally mutable, meaning you can both read and write to it.
- 解説：段落 5 では `ref.current` は意図的に変更可能で、読み書きの両方ができ、React が追跡しない「秘密のポケット」だと説明されています。読み取り専用で追跡されるという選択肢は逆です。段落 8 では ref は再レンダー間で保持されるとあるため、リセットされるという選択肢も誤りです。イベントハンドラに限るという記述は本文にありません。

**Q3**（vocabulary）The word "retained" in paragraph 8 is closest in meaning to ...
　段落 8 の「retained」に最も近い意味はどれですか。
- A. copied
- B. hidden
- **C. kept**
- D. deleted
- 正解 C（検証モデル C）
- 根拠（段落 8）：Like state, refs are retained by React between re-renders.
- 解説：「retained」は「保持される」という意味で、ここでは再レンダーの間も ref の値が失われず保たれることを表します。そのため「kept」が最も近い意味です。「copied」「hidden」「deleted」は写す・隠す・消す意味で、再レンダーの間も値が保たれるという内容に合いません。

### 本文と和訳

(1) When you want a component to "remember" some information, but you don't want that information to trigger new renders, you can use a ref.
　訳：コンポーネントに何らかの情報を「記憶」させたいが、その情報によって新たなレンダーを引き起こしたくない場合は、ref を使うことができます。

### Adding a ref to your component
　訳：コンポーネントに ref を追加する

(2) You can add a ref to your component by importing the `useRef` Hook from React:
　訳：React から `useRef` Hook をインポートすることで、コンポーネントに ref を追加できます。

```
import { useRef } from 'react';
```

(3) Inside your component, call the `useRef` Hook and pass the initial value that you want to reference as the only argument. For example, here is a ref to the value `0`:
　訳：コンポーネント内で `useRef` Hook を呼び出し、参照したい初期値を唯一の引数として渡します。たとえば、値 `0` への ref は次のようになります。

```
const ref = useRef(0);
```

(4) `useRef` returns an object like this:
　訳：`useRef` は次のようなオブジェクトを返します。

```
{
  current: 0 // The value you passed to useRef
}
```

(5) You can access the current value of that ref through the `ref.current` property. This value is intentionally mutable, meaning you can both read and write to it. It's like a secret pocket of your component that React doesn't track. (This is what makes it an "escape hatch" from React's one-way data flow.)
　訳：その ref の現在の値には、`ref.current` プロパティを通じてアクセスできます。この値は意図的に変更可能になっており、読み取りも書き込みもできます。これは、React が追跡しない、コンポーネントの秘密のポケットのようなものです。(これこそが、ref を React の単方向データフローからの「避難口」にしているものです)

(6) For example, a button can increment `ref.current` on every click.
　訳：たとえば、ボタンをクリックするたびに `ref.current` を増やすことができます。

(7) The ref points to a number, but, like state, you could point to anything: a string, an object, or even a function. Unlike state, ref is a plain JavaScript object with the `current` property that you can read and modify.
　訳：この ref は数値を指していますが、state と同様に、文字列、オブジェクト、さらには関数など、何でも指すことができます。state とは異なり、ref は `current` プロパティを持つ単なる JavaScript オブジェクトで、読み取りも変更もできます。

(8) Note that the component doesn't re-render with every increment. Like state, refs are retained by React between re-renders. However, setting state re-renders a component. Changing a ref does not!
　訳：増加のたびにコンポーネントが再レンダーされるわけではないことに注意してください。state と同様に、ref は再レンダーの間も React によって保持されます。しかし、state を設定するとコンポーネントは再レンダーされますが、ref を変更しても再レンダーされません!

### 用語集

- 段落 1：trigger（trigger）＝(処理などを)引き起こす、発生させる
- 段落 1：renders（render）＝レンダー(コンポーネントの描画処理)
- 段落 3：reference（reference）＝参照する
- 段落 3：argument（argument）＝引数
- 段落 5：intentionally（intentionally）＝意図的に
- 段落 5：mutable（mutable）＝変更可能な
- 段落 5：track（track）＝(変更などを)追跡する、監視する
- 段落 5：escape hatch（escape hatch）＝避難口、通常の仕組みから抜け出すための手段
- 段落 5：one-way data flow（one-way data flow）＝単方向データフロー
- 段落 6：increment（increment）＝(値を)1増やす
- 段落 7：points to（point to）＝〜を指す、参照する
- 段落 7：modify（modify）＝変更する、修正する
- 段落 8：retained（retain）＝保持される、維持される
- 段落 8：re-renders（re-render）＝再レンダー

## 問題 2178：Choosing between event handlers and Effects（239 語）

- React 公式ドキュメント（CC-BY-4.0）・Easy・https://github.com/reactjs/react.dev/blob/main/src/content/learn/separating-events-from-effects.md

**Q1**（main_idea）How does the passage contrast event handlers with Effects?
　この文章はイベントハンドラと Effect をどのように対比していますか。
- A. Event handlers re-synchronize when a prop changes, while Effects run only after a user action.　（イベントハンドラは props が変わると再同期し、Effect はユーザー操作の後にだけ実行される。）
- B. Event handlers and Effects both re-run whenever any value from the last render is different.　（イベントハンドラと Effect はどちらも、前回のレンダーから何らかの値が変わるたびに再実行される。）
- **C. Event handlers respond to a particular user action, while Effects also react to changed values.**　（イベントハンドラは特定のユーザー操作に反応し、Effect は値の変化にも反応する。）
- D. Effects run only on a user interaction, while event handlers re-run when the same state changes.　（Effect はユーザー操作のときだけ実行され、イベントハンドラは同じ state が変わると再実行される。）
- 正解 C（検証モデル C）
- 根拠（段落 1）：Unlike event handlers, Effects re-synchronize if some value they read, like a prop or a state variable, is different from what it was during the last render.
- 解説：段落 1 によると、イベントハンドラは同じ操作を再度行ったときだけ再実行され、Effect は読み取る値(prop や state)が前回のレンダーから変わると再同期します。「イベントハンドラが props の変更で再同期する」「Effect がユーザー操作のときだけ動く」は役割が逆です。両方が値の変化で再実行されるという選択肢も、イベントハンドラの説明と矛盾します。

**Q2**（detail）According to paragraph 7, what does the user expect about sending a message?
　段落 7 によると、メッセージの送信についてユーザーは何を期待していますか。
- A. The user wants messages to be sent automatically whenever the chat room is selected.　（ユーザーは、チャットルームが選択されるたびにメッセージが自動的に送信されることを望んでいる。）
- **B. The user expects a message to be sent only because they clicked that button.**　（ユーザーは、そのボタンをクリックしたことだけを理由にメッセージが送信されると期待している。）
- C. The user would like a message to be sent after the component renders again.　（ユーザーは、コンポーネントが再レンダーされた後にメッセージが送信されることを望んでいる。）
- D. The user needs the message to be sent whenever the input text changes.　（ユーザーは、入力テキストが変わるたびにメッセージが送信される必要があると考えている。）
- 正解 B（検証モデル B）
- 根拠（段落 7）：From the user's perspective, sending a message should happen because the particular "Send" button was clicked.
- 解説：段落 7 は、ユーザーの視点ではメッセージ送信は特定の「Send」ボタンがクリックされたことが理由で起こるべきだと述べています。それ以外のタイミングや理由で送ると、ユーザーは不満を持ちます。チャットルーム選択時の自動接続は別の要件で、メッセージ送信ではありません。再レンダーや入力の変化も送信の理由として挙げられていません。

**Q3**（purpose）Why does the author show the `handleSendClick` code example in this passage?
　著者はなぜこの文章で `handleSendClick` のコード例を示しているのですか。
- A. to show that the message is sent each time the component renders　（コンポーネントがレンダーされるたびにメッセージが送信されることを示すため）
- **B. to show that the code runs only when the user presses the button**　（ユーザーがボタンを押したときにだけコードが実行されることを示すため）
- C. to show that a button click can trigger a re-synchronization of values　（ボタンのクリックが値の再同期を引き起こしうることを示すため）
- D. to show that the code runs when the chat room connection changes　（チャットルームの接続が変わったときにコードが実行されることを示すため）
- 正解 B（検証モデル B）
- 根拠（段落 8）：With an event handler, you can be sure that `sendMessage(message)` will only run if the user presses the button.
- 解説：段落 8 は、イベントハンドラを使えば `sendMessage(message)` はユーザーがボタンを押したときにだけ実行されると確信できる、と述べています。レンダーごとの送信や接続変更での実行、再同期は Effect の性質であり、このコード例の目的ではありません。

### 本文と和訳

(1) Event handlers only re-run when you perform the same interaction again. Unlike event handlers, Effects re-synchronize if some value they read, like a prop or a state variable, is different from what it was during the last render. Sometimes, you also want a mix of both behaviors: an Effect that re-runs in response to some values but not others. This page will teach you how to do that.
　訳：イベントハンドラは、同じ操作をもう一度行ったときにだけ再実行されます。イベントハンドラとは異なり、Effect は、prop や state 変数のように読み取っている何らかの値が前回のレンダー時と違っている場合に再同期します。場合によっては、両方の挙動を組み合わせたいこともあります。つまり、ある値には反応して再実行されるが、他の値には反応しない Effect です。このページでは、その方法を説明します。

### Choosing between event handlers and Effects
　訳：イベントハンドラと Effect の選び方

(2) First, let's recap the difference between event handlers and Effects.
　訳：まず、イベントハンドラと Effect の違いをおさらいしましょう。

(3) Imagine you're implementing a chat room component. Your requirements look like this:
　訳：チャットルームのコンポーネントを実装しているところを想像してください。要件は次のとおりです。

(4) - Your component should automatically connect to the selected chat room.
　訳：コンポーネントは、選択されたチャットルームに自動的に接続すること。

(5) - When you click the "Send" button, it should send a message to the chat.
　訳：「Send」ボタンをクリックしたら、チャットにメッセージを送信すること。

(6) Let's say you've already implemented the code for them, but you're not sure where to put it. Should you use event handlers or Effects? Every time you need to answer this question, consider why the code needs to run.
　訳：これらのコードはすでに実装してあるものの、どこに置くべきか迷っているとしましょう。イベントハンドラを使うべきでしょうか、それとも Effect でしょうか。この問いに答える必要があるときは、そのコードがなぜ実行される必要があるのかを考えてください。

### Event handlers run in response to specific interactions
　訳：イベントハンドラは特定の操作に応じて実行される

(7) From the user's perspective, sending a message should happen because the particular "Send" button was clicked. The user will get rather upset if you send their message at any other time or for any other reason. This is why sending a message should be an event handler. Event handlers let you handle specific interactions:
　訳：ユーザーの視点から見ると、メッセージの送信は、特定の「Send」ボタンがクリックされたことを理由に起こるべきです。それ以外のタイミングや理由でメッセージを送ると、ユーザーはかなり不満に思うでしょう。これが、メッセージの送信をイベントハンドラにすべき理由です。イベントハンドラを使うと、特定の操作を処理できます。

```
function ChatRoom({ roomId }) {
  const [message, setMessage] = useState('');
  // ...
  function handleSendClick() {
    sendMessage(message);
  }
  // ...
  return (
    <>
      <input value={message} onChange={e => setMessage(e.target.value)} />
      <button onClick={handleSendClick}>Send</button>
    </>
  );
}
```

(8) With an event handler, you can be sure that `sendMessage(message)` will only run if the user presses the button.
　訳：イベントハンドラを使えば、`sendMessage(message)` はユーザーがボタンを押したときにだけ実行されると確信できます。

### 用語集

- 段落 1：re-run（re-run）＝再実行される
- 段落 1：re-synchronize（re-synchronize）＝再同期する
- 段落 1：a mix of（a mix of）＝〜の組み合わせ、混合
- 段落 1：in response to（in response to）＝〜に応じて、〜に反応して
- 段落 2：recap（recap）＝要点を振り返る、おさらいする
- 段落 3：implementing（implement）＝実装する
- 段落 3：requirements（requirement）＝要件
- 段落 6：Let's say（let's say）＝〜だとしましょう
- 段落 7：perspective（perspective）＝視点、観点
- 段落 7：particular（particular）＝特定の
- 段落 7：rather（rather）＝かなり、むしろ
- 段落 7：upset（upset）＝腹を立てた、不満な
- 段落 8：be sure that（be sure that）＝〜だと確信できる

## 問題 2145：Accessing another component's DOM nodes（224 語）

- React 公式ドキュメント（CC-BY-4.0）・Easy・https://github.com/reactjs/react.dev/blob/main/src/content/learn/manipulating-the-dom-with-refs.md

**Q1**（detail）According to paragraph 1, what is a risk of manually manipulating another component's DOM nodes?
　段落 1 によると、別のコンポーネントのDOMノードを手動で操作することのリスクは何ですか。
- A. It prevents a child component from ever receiving a prop from its parent.　（子コンポーネントが親からpropを受け取ることが一切できなくなる。）
- B. It can make the parent component slower because refs are copied on every render.　（レンダーのたびにrefがコピーされるため、親コンポーネントが遅くなる可能性がある。）
- **C. It can make the code easy to break when another component's DOM nodes are changed directly.**　（別のコンポーネントのDOMノードを直接変更すると、コードが壊れやすくなる可能性がある。）
- D. It requires each DOM node to be created again whenever the ref changes.　（refが変わるたびに、各DOMノードを作り直す必要がある。）
- 正解 C（検証モデル C）
- 根拠（段落 1）：Manually manipulating another component's DOM nodes can make your code fragile.
- 解説：段落 1 では、他のコンポーネントのDOMノードを手動で操作するとコードが fragile(壊れやすい)になりうると述べています。パフォーマンス低下やDOMノードの再作成については述べられていません。また、refは他のpropと同じように親から子へ渡せるので、propを受け取れなくなるという選択肢も誤りです。

**Q2**（detail）According to paragraph 6, what does `useImperativeHandle` do?
　段落 6 によると、`useImperativeHandle` は何をしますか。
- **A. It makes the ref point to a custom object, so the parent can use only what that object provides.**　（refがカスタムオブジェクトを指すようになり、親はそのオブジェクトが提供するものだけを使えるようになる。）
- B. It creates a second input element inside the parent, so the child no longer needs a ref.　（親の中に2つ目のinput要素が作られるため、子はrefを必要としなくなる。）
- C. It lets the parent component call every method and change every style of the input.　（親コンポーネントが、inputのあらゆるメソッドを呼び出し、あらゆるスタイルを変更できるようになる。）
- D. It passes the ref to a built-in component, so React sets the `.current` property automatically.　（refが組み込みコンポーネントに渡され、React が `.current` プロパティを自動的に設定する。）
- 正解 A（検証モデル A）
- 根拠（段落 6）：However, `useImperativeHandle` instructs React to provide your own special object as the value of a ref to the parent component.
- 解説：段落 6 によると、`useImperativeHandle` を使うと、ref の値として独自の特別なオブジェクトが親に渡されます。そのため親は、そのオブジェクトにあるもの(この例では `focus` メソッドだけ)しか使えません。DOMノードをそのまま渡す場合は、`focus()` 以外にCSSの変更なども可能になります。組み込みコンポーネントにrefを渡して `.current` が設定される話は、`useImperativeHandle` ではなく前半の例の説明です。

**Q3**（vocabulary）The word "restrict" in paragraph 5 is closest in meaning to ...
　段落 5 の「restrict」に最も近い意味はどれですか。
- A. to hold
- B. to expose
- C. to remove
- **D. to limit**
- 正解 D（検証モデル C）
- 根拠（段落 5）：In uncommon cases, you may want to restrict the exposed functionality.
- 解説：「restrict the exposed functionality」は、親に公開されている機能を制限するという意味です。直前で、DOM要素をそのまま渡すと `focus()` 以外のこともできてしまうと述べられており、その範囲を狭めたいという流れなので「制限する」が合います。「to hold」は保持する、「to expose」は公開する（本文の exposed と同じ向き）、「to remove」は取り除く意味で、公開する範囲を狭めるという流れに合いません。

### 本文と和訳

### Accessing another component's DOM nodes
　訳：別のコンポーネントのDOMノードにアクセスする

(1) Refs are an escape hatch. Manually manipulating another component's DOM nodes can make your code fragile.
　訳：ref は脱出口(escape hatch)です。別のコンポーネントのDOMノードを手動で操作すると、コードが壊れやすくなることがあります。

(2) You can pass refs from parent component to child components just like any other prop.
　訳：ref は、他の prop と同じように、親コンポーネントから子コンポーネントへ渡せます。

```
import { useRef } from 'react';

function MyInput({ ref }) {
  return <input ref={ref} />;
}

function MyForm() {
  const inputRef = useRef(null);
  return <MyInput ref={inputRef} />
}
```

(3) In the above example, a ref is created in the parent component, `MyForm`, and is passed to the child component, `MyInput`. `MyInput` then passes the ref to `<input>`. Because `<input>` is a built-in component React sets the `.current` property of the ref to the `<input>` DOM element.
　訳：上の例では、ref は親コンポーネントの `MyForm` で作成され、子コンポーネントの `MyInput` に渡されます。そして `MyInput` がその ref を `<input>` に渡します。`<input>` は組み込みコンポーネントなので、React は ref の `.current` プロパティに `<input>` のDOM要素を設定します。

(4) The `inputRef` created in `MyForm` now points to the `<input>` DOM element returned by `MyInput`. A click handler created in `MyForm` can access `inputRef` and call `focus()` to set the focus on `<input>`.
　訳：`MyForm` で作成された `inputRef` は、`MyInput` が返す `<input>` のDOM要素を指すようになります。`MyForm` で作成されたクリックハンドラは `inputRef` にアクセスし、`focus()` を呼び出して `<input>` にフォーカスを当てることができます。

### Exposing a subset of the API with an imperative handle
　訳：imperative handle で API の一部だけを公開する

(5) In the above example, the ref passed to `MyInput` is passed on to the original DOM input element. This lets the parent component call `focus()` on it. However, this also lets the parent component do something else--for example, change its CSS styles. In uncommon cases, you may want to restrict the exposed functionality. You can do that with `useImperativeHandle`.
　訳：上の例では、`MyInput` に渡された ref は、元のDOMのinput要素にそのまま渡されます。これにより、親コンポーネントはそれに対して `focus()` を呼び出せます。しかし、これにより親コンポーネントは他のこと、たとえばCSSスタイルの変更なども行えてしまいます。まれなケースでは、公開する機能を制限したいことがあります。それには `useImperativeHandle` を使います。

(6) Inside `MyInput`, a separate `realInputRef` holds the actual input DOM node. However, `useImperativeHandle` instructs React to provide your own special object as the value of a ref to the parent component. So `inputRef.current` inside the parent component will only have the `focus` method. In this case, the ref "handle" is not the DOM node, but the custom object you create inside `useImperativeHandle` call.
　訳：`MyInput` の中では、別の `realInputRef` が実際の input のDOMノードを保持しています。しかし `useImperativeHandle` は、親コンポーネントへの ref の値として、独自の特別なオブジェクトを提供するよう React に指示します。そのため、親コンポーネント内の `inputRef.current` には `focus` メソッドしかありません。この場合、ref の「ハンドル」はDOMノードではなく、`useImperativeHandle` の呼び出し内で作成したカスタムオブジェクトです。

### 用語集

- 段落 1：escape hatch（escape hatch）＝通常の仕組みでは対応できないときに使う非常用の手段
- 段落 1：manipulating（manipulate）＝直接操作する
- 段落 1：fragile（fragile）＝壊れやすい、変更に弱い
- 段落 3：built-in（built-in）＝組み込みの、標準で用意されている
- 段落 4：points to（point to）＝〜を指し示す、参照する
- 段落 -：subset（subset）＝一部分、部分集合
- 段落 -：imperative（imperative）＝命令的な
- 段落 5：passed on to（pass on to）＝〜へ受け渡される
- 段落 5：restrict（restrict）＝制限する
- 段落 5：exposed（expose）＝外部に公開された
- 段落 5：functionality（functionality）＝機能
- 段落 6：holds（hold）＝保持する
- 段落 6：instructs（instruct）＝指示する
- 段落 6：handle（handle）＝ハンドル(操作するために外部へ渡す参照)

## 問題 2146：When React attaches the refs（329 語）

- React 公式ドキュメント（CC-BY-4.0）・Easy・https://github.com/reactjs/react.dev/blob/main/src/content/learn/manipulating-the-dom-with-refs.md

**Q1**（main_idea）What is the main purpose of the section about `flushSync`?
　`flushSync` についての節の主な目的は何ですか。
- A. It shows how to move the scrolling code into an Effect so that it runs after the commit.　（コミットの後で実行されるように、スクロールのコードを Effect に移す方法を示している。）
- B. It explains how to delay the DOM update until the scrolling code has finished running.　（スクロールのコードが実行し終わるまで DOM の更新を遅らせる方法を説明している。）
- C. It describes how the commit phase resets refs to `null` before the list is rendered again.　（リストが再びレンダーされる前に、コミットフェーズが ref を `null` にリセットする仕組みを説明している。）
- **D. It explains how to make the DOM change immediately so that later code can see the new item.**　（後続のコードが新しい項目を参照できるように、DOM の変更をすぐに反映させる方法を説明している。）
- 正解 D（検証モデル D）
- 根拠（段落 10）：To fix this issue, you can force React to update ("flush") the DOM synchronously.
- 解説：この節は、`setTodos` がすぐには DOM を更新しないためにスクロールが1項目分遅れる問題を、`flushSync` で DOM を同期的に更新して解決する方法を説明しています。DOM 更新を遅らせる、という説明は逆です。スクロールのコードを Effect に移すことは述べられていません。ref を `null` にリセットする話は前の節の内容で、この節の主題ではありません。

**Q2**（detail）According to the passage, when does React set `ref.current` to the DOM nodes?
　この文章によると、React はいつ `ref.current` に DOM ノードを設定しますか。
- **A. Right after the DOM changes have been applied during the commit phase.**　（コミットフェーズで DOM の変更が適用された直後。）
- B. At the end of the render phase, once React has decided what should appear on the screen.　（React が画面に表示する内容を決め終えた、レンダーフェーズの終わり。）
- C. Whenever an event handler reads the ref for the first time after an update.　（更新の後、イベントハンドラーが初めてその ref を読み取るたび。）
- D. Just before the DOM changes are applied, at the start of the commit phase.　（DOM の変更が適用される直前、コミットフェーズの開始時。）
- 正解 A（検証モデル A）
- 根拠（段落 5）：After updating the DOM, React immediately sets them to the corresponding DOM nodes.
- 解説：段落 5 によると、React は DOM を更新した後すぐに `ref.current` を対応する DOM ノードに設定します。DOM 更新の前には、影響を受ける `ref.current` は `null` にされます。レンダーフェーズの終わりに設定されるわけではなく、設定のタイミングはイベントハンドラーが読み取るかどうかとも関係ありません。

**Q3**（vocabulary）The phrase "lags behind" in paragraph 9 is closest in meaning to ...
　段落 9 の「lags behind」に最も近い意味はどれですか。
- A. moves ahead of the newest item in the list
- **B. stays one step late compared with the latest state**
- C. stops before it reaches the list at all
- D. repeats the previous action twice in a row
- 正解 B（検証モデル B）
- 根拠（段落 9）：This is why scrolling always "lags behind" by one item.
- 解説：「lags behind」は「遅れる」という意味です。ここではスクロールが、最新の状態(追加した todo)より1項目分遅れることを表しています。「moves ahead of …」は逆に先へ進む意味、「stops before …」はリストまで届かない意味、「repeats …」は同じ動作を 2 回する意味で、1 項目分遅れるという内容に合いません。

**Q4**（purpose）Why does the author mention event handlers in paragraph 6?
　著者はなぜ段落 6 でイベントハンドラーに言及していますか。
- **A. To indicate where refs are normally accessed in everyday code.**　（日常的なコードで ref が通常どこでアクセスされるかを示すため。）
- B. To explain that event handlers run during rendering and so see outdated DOM nodes.　（イベントハンドラーはレンダー中に実行されるので、古い DOM ノードを参照してしまうと説明するため。）
- C. To show where React resets `ref.current` to `null` before the DOM is updated.　（DOM が更新される前に React が `ref.current` を `null` にリセットする場所を示すため。）
- D. To introduce Effects as the usual place where refs should be read.　（ref を読み取る通常の場所として Effect を紹介するため。）
- 正解 A（検証モデル A）
- 根拠（段落 6）：Usually, you will access refs from event handlers.
- 解説：段落 6 の冒頭で、ref には通常イベントハンドラーからアクセスすると述べ、ref を扱う一般的な場所を示しています。Effect は、適した特定のイベントがない場合にのみ必要になるかもしれないものとして紹介されており、通常の場所ではありません。`null` へのリセットはコミット中に React が行う処理で、イベントハンドラーとは関係がありません。また、イベントハンドラーがレンダー中に実行されるとも書かれていません。

### 本文と和訳

### When React attaches the refs
　訳：React が ref を取り付けるタイミング

(1) In React, every update is split in two phases:
　訳：React では、すべての更新は2つのフェーズに分かれています。

(2) - During render, React calls your components to figure out what should be on the screen.
　訳：レンダー中に、React はコンポーネントを呼び出して、画面に何を表示すべきかを割り出します。

(3) - During commit, React applies changes to the DOM.
　訳：コミット中に、React は変更を DOM に適用します。

(4) In general, you don't want to access refs during rendering. That goes for refs holding DOM nodes as well. During the first render, the DOM nodes have not yet been created, so `ref.current` will be `null`. And during the rendering of updates, the DOM nodes haven't been updated yet. So it's too early to read them.
　訳：一般に、レンダー中に ref へアクセスするのは避けるべきです。これは DOM ノードを保持する ref にも当てはまります。最初のレンダー中は DOM ノードがまだ作成されていないため、`ref.current` は `null` になります。また、更新のレンダー中は、DOM ノードがまだ更新されていません。そのため、読み取るには早すぎるのです。

(5) React sets `ref.current` during the commit. Before updating the DOM, React sets the affected `ref.current` values to `null`. After updating the DOM, React immediately sets them to the corresponding DOM nodes.
　訳：React は `ref.current` をコミット中に設定します。DOM を更新する前に、React は影響を受ける `ref.current` の値を `null` に設定します。DOM を更新した後は、すぐにそれらを対応する DOM ノードに設定します。

(6) Usually, you will access refs from event handlers. If you want to do something with a ref, but there is no particular event to do it in, you might need an Effect. We will discuss Effects on the next pages.
　訳：通常、ref にはイベントハンドラーからアクセスします。ref を使って何かをしたいものの、それを行うのに適した特定のイベントがない場合は、Effect が必要になるかもしれません。Effect については次のページで説明します。

### Flushing state updates synchronously with flushSync
　訳：flushSync で state の更新を同期的に反映させる

(7) Consider code like this, which adds a new todo and scrolls the screen down to the last child of the list. Notice how, for some reason, it always scrolls to the todo that was just before the last added one.
　訳：次のようなコードを考えてみましょう。これは新しい todo を追加し、画面をリストの最後の子要素までスクロールします。なぜか、いつも最後に追加した todo の1つ前の todo までスクロールされることに注目してください。

(8) The issue is with these two lines:
　訳：問題は次の2行にあります。

```
setTodos([ ...todos, newTodo]);
listRef.current.lastChild.scrollIntoView();
```

(9) In React, state updates are queued. Usually, this is what you want. However, here it causes a problem because `setTodos` does not immediately update the DOM. So the time you scroll the list to its last element, the todo has not yet been added. This is why scrolling always "lags behind" by one item.
　訳：React では、state の更新はキューに入れられます。通常はそれが望ましい動作です。しかしここでは、`setTodos` がすぐには DOM を更新しないため、問題が起こります。そのため、リストの最後の要素までスクロールする時点では、todo がまだ追加されていません。これが、スクロールがいつも1項目分「遅れる」理由です。

(10) To fix this issue, you can force React to update ("flush") the DOM synchronously. To do this, import `flushSync` from `react-dom` and wrap the state update into a `flushSync` call:
　訳：この問題を解決するには、React に DOM を同期的に更新(「フラッシュ」)させることができます。そのためには、`react-dom` から `flushSync` をインポートし、state の更新を `flushSync` の呼び出しで包みます。

```
flushSync(() => {
  setTodos([ ...todos, newTodo]);
});
listRef.current.lastChild.scrollIntoView();
```

(11) This will instruct React to update the DOM synchronously right after the code wrapped in `flushSync` executes. As a result, the last todo will already be in the DOM by the time you try to scroll to it.
　訳：これにより、`flushSync` で包まれたコードが実行された直後に、React は DOM を同期的に更新するようになります。その結果、スクロールしようとする時点で、最後の todo はすでに DOM に存在しています。

### 用語集

- 段落 -：attaches（attach）＝(refを)取り付ける、関連付ける
- 段落 1：phases（phase）＝段階、フェーズ
- 段落 2：figure out（figure out）＝(計算や判断によって)把握する、割り出す
- 段落 4：goes for（go for）＝〜にも当てはまる
- 段落 5：affected（affected）＝影響を受ける、対象となる
- 段落 5：corresponding（corresponding）＝対応する
- 段落 6：particular（particular）＝特定の
- 段落 -：synchronously（synchronously）＝同期的に
- 段落 9：queued（queue）＝キューに入れられる、順番待ちにされる
- 段落 9：lags behind（lag behind）＝遅れる、後れを取る
- 段落 10：flush（flush）＝(保留中の更新を)即座に反映させる
- 段落 10：wrap（wrap）＝(関数呼び出しなどで)包む
- 段落 11：instruct（instruct）＝〜に指示する
- 段落 11：executes（execute）＝実行される

## 問題 2125：Avoid redundant state（256 語）

- React 公式ドキュメント（CC-BY-4.0）・Easy・https://github.com/reactjs/react.dev/blob/main/src/content/learn/choosing-the-state-structure.md

**Q1**（main_idea）What is the main point of this passage?
　この文章の主な主張は何ですか。
- A. Props should be copied into state so that child components can update them freely.　（子コンポーネントが自由に更新できるように、propsをstateにコピーすべきである。）
- **B. State should not hold values that can be derived from props or other state during rendering.**　（stateには、レンダー中にpropsや他のstateから導出できる値を持たせるべきではない。）
- C. Every value shown in a component should be stored in its own state variable.　（コンポーネントに表示されるすべての値は、それぞれ独自のstate変数に保存すべきである。）
- D. State variables should be computed in change handlers so that rendering stays fast.　（レンダリングを速く保つために、state変数は変更ハンドラー内で計算すべきである。）
- 正解 B（検証モデル B）
- 根拠（段落 1）：If you can calculate some information from the component's props or its existing state variables during rendering, you should not put that information into that component's state.
- 解説：段落 1 は、レンダー中にpropsや既存のstateから計算できる情報はstateに入れるべきではないと述べています。「すべての値を個別のstateにする」は逆の内容です。propsをstateにコピーする案は、段落 6〜8 で問題があるとされています。変更ハンドラー内で計算するという話は本文にありません。

**Q2**（detail）According to paragraph 7, what happens to `color` if the parent later passes a different `messageColor`?
　段落 7 によると、親が後から別の `messageColor` を渡した場合、`color` はどうなりますか。
- A. The `messageColor` prop becomes fixed after the first render and cannot be changed by the parent.　（`messageColor` propは最初のレンダー後に固定され、親が変更できなくなる。）
- **B. The `color` state keeps its first value and does not follow later changes to `messageColor`.**　（`color` stateは最初の値を保持し、その後の `messageColor` の変更には追従しない。）
- C. The `color` state changes only after the child calls `setColor` with the new `messageColor` value.　（`color` stateは、子が新しい `messageColor` の値で `setColor` を呼んだ後にのみ変わる。）
- D. The `color` state is reset to the new value of `messageColor` each time the parent re-renders.　（`color` stateは、親が再レンダーされるたびに新しい `messageColor` の値にリセットされる。）
- 正解 B（検証モデル B）
- 根拠（段落 7）：The state is only initialized during the first render.
- 解説：段落 7 によると、stateは最初のレンダー時にしか初期化されないため、親が別の `messageColor` を渡しても `color` は更新されません。親の再レンダーのたびにリセットされるという内容は本文と矛盾します。`setColor` に関する記述や、propが固定されるという記述は本文にありません。propは親が後から別の値を渡せます。

**Q3**（inference）For what purpose does the author say mirroring a prop in state makes sense?
　著者は、prop を state にミラーするのはどのような目的のときに意味があると述べていますか。
- A. It is done to keep the value in sync with the parent.　（値を親と同期させ続けるために行う。）
- B. It is done to avoid calculating a value during render.　（レンダー中に値を計算することを避けるために行う。）
- **C. It is done intentionally to ignore later changes to that prop.**　（そのpropの後の変更を意図的に無視するために行う。）
- D. It is done to shorten the name of a prop.　（propの名前を短くするために行う。）
- 正解 C（検証モデル C）
- 根拠（段落 10）："Mirroring" props into state only makes sense when you want to ignore all updates for a specific prop.
- 解説：段落 10 では、特定のpropの更新をすべて無視したいときにのみ、propsをstateにミラーすることに意味があるとしています。そのため名前を `initial` や `default` で始めます。親との同期を保つ目的では、むしろ同期がずれてしまいます(段落 9)。名前を短くするには定数を使う方法が示されています(段落 8)。レンダー中の計算を避ける目的は述べられていません。

### 本文と和訳

### Avoid redundant state
　訳：冗長なstateを避ける

(1) If you can calculate some information from the component's props or its existing state variables during rendering, you should not put that information into that component's state.
　訳：レンダー中にコンポーネントのpropsや既存のstate変数から計算できる情報は、そのコンポーネントのstateに入れるべきではありません。

(2) For example, take this form. It works, but can you find any redundant state in it?
　訳：例として、このフォームを見てみましょう。動作はしますが、冗長なstateを見つけられますか?

(3) This form has three state variables: `firstName`, `lastName`, and `fullName`. However, `fullName` is redundant. You can always calculate `fullName` from `firstName` and `lastName` during render, so remove it from state.
　訳：このフォームには `firstName`、`lastName`、`fullName` という3つのstate変数があります。しかし、`fullName` は冗長です。`fullName` は常にレンダー中に `firstName` と `lastName` から計算できるので、stateから削除しましょう。

(4) Here, `fullName` is not a state variable. Instead, it's calculated during render:
　訳：ここでは、`fullName` はstate変数ではありません。代わりに、レンダー中に計算されます。

```
const fullName = firstName + ' ' + lastName;
```

(5) As a result, the change handlers don't need to do anything special to update it. When you call `setFirstName` or `setLastName`, you trigger a re-render, and then the next `fullName` will be calculated from the fresh data.
　訳：その結果、変更ハンドラーは `fullName` を更新するために特別なことをする必要がありません。`setFirstName` や `setLastName` を呼ぶと再レンダーが発生し、次の `fullName` は最新のデータから計算されます。

### Don't mirror props in state
　訳：propsをstateにミラーしない

(6) A common example of redundant state is code like this:
　訳：冗長なstateのよくある例は、次のようなコードです。

```
function Message({ messageColor }) {
  const [color, setColor] = useState(messageColor);
```

(7) Here, a `color` state variable is initialized to the `messageColor` prop. The problem is that if the parent component passes a different value of `messageColor` later (for example, `'red'` instead of `'blue'`), the `color` state variable would not be updated! The state is only initialized during the first render.
　訳：ここでは、`color` state変数が `messageColor` propで初期化されています。問題は、親コンポーネントが後で別の `messageColor` の値(たとえば `'blue'` ではなく `'red'`)を渡した場合、`color` state変数は更新されないことです! stateは最初のレンダー時にのみ初期化されます。

(8) This is why "mirroring" some prop in a state variable can lead to confusion. Instead, use the `messageColor` prop directly in your code. If you want to give it a shorter name, use a constant:
　訳：これが、あるpropをstate変数に「ミラーする」ことが混乱につながる理由です。代わりに、コード内で `messageColor` propを直接使いましょう。もっと短い名前を付けたい場合は、定数を使います。

```
function Message({ messageColor }) {
  const color = messageColor;
```

(9) This way it won't get out of sync with the prop passed from the parent component.
　訳：こうすれば、親コンポーネントから渡されるpropと同期がずれることはありません。

(10) "Mirroring" props into state only makes sense when you want to ignore all updates for a specific prop. By convention, start the prop name with `initial` or `default` to clarify that its new values are ignored:
　訳：propsをstateに「ミラーする」ことに意味があるのは、特定のpropの更新をすべて無視したい場合だけです。慣習として、そのpropの新しい値が無視されることを明確にするために、prop名を `initial` や `default` で始めます。

```
function Message({ initialColor }) {
  // The `color` state variable holds the *first* value of `initialColor`.
  // Further changes to the `initialColor` prop are ignored.
  const [color, setColor] = useState(initialColor);
```

### 用語集

- 段落 1：calculate（calculate）＝(値を)計算して求める、導出する
- 段落 3：redundant（redundant）＝冗長な、他の値から導出できて不要な
- 段落 5：handlers（handler）＝ハンドラー(イベントを処理する関数)
- 段落 5：trigger（trigger）＝(処理や動作を)引き起こす
- 段落 5：fresh（fresh）＝最新の
- 段落 7：initialized（initialize）＝初期化される、初期値を与えられる
- 段落 7：passes（pass）＝(値を)渡す
- 段落 8：mirroring（mirror）＝(propsをそのままstateに)写し取ること
- 段落 8：lead to（lead to）＝(結果として)〜につながる、〜を引き起こす
- 段落 9：out of sync（out of sync）＝同期がずれて
- 段落 10：By convention（by convention）＝慣習として
- 段落 10：clarify（clarify）＝明確にする

## 問題 2173：Event propagation（358 語）

- React 公式ドキュメント（CC-BY-4.0）・Easy・https://github.com/reactjs/react.dev/blob/main/src/content/learn/responding-to-events.md

**Q1**（main_idea）What is the main idea of this passage?
　このパッセージの主旨は何ですか?
- A. It explains why React events reach only the clicked element, not its parent elements.　（React のイベントがクリックされた要素にしか届かず、親要素には届かない理由を説明している。）
- B. It explains how to pass handlers down as props so parents can react to buttons.　（親コンポーネントがボタンに反応できるように、ハンドラを props として下に渡す方法を説明している。）
- C. It explains how to replace bubbling with capture so handlers run in a fixed order.　（バブリングをキャプチャに置き換えて、ハンドラを決まった順序で実行する方法を説明している。）
- **D. It explains how events move through nested elements and how to control their path.**　（ネストされた要素の間でイベントがどのように移動するか、そしてその経路をどう制御するかを説明している。）
- 正解 D（検証モデル D）
- 根拠（段落 1）：Event handlers will also catch events from any children your component might have.
- 解説：このパッセージは、イベントが子から親へバブリング(伝播)すること、`e.stopPropagation()` で止められること、Capture で先にイベントを受け取れることを説明しており、イベントの動きとその制御が中心です。「親要素には届かない」という選択肢は、イベントが親へ伝播するという本文と逆です。「props として渡す」話は例の一部にすぎず主題ではありません。キャプチャはバブリングを置き換えるものではなく、まれに追加で使うものです。

**Q2**（detail）According to the passage, how does `onScroll` differ from other events in React?
　パッセージによると、React において `onScroll` は他のイベントとどう違いますか?
- **A. A scroll handler reacts only to events on its own element, not to ones from children.**　（スクロールのハンドラは、自分自身の要素のイベントにのみ反応し、子要素からのイベントには反応しない。）
- B. Scroll handlers are skipped whenever a click handler in the same tree calls e.stopPropagation().　（同じツリー内のクリックハンドラが e.stopPropagation() を呼ぶと、スクロールのハンドラは必ずスキップされる。）
- C. Scroll events propagate like other events, but only when a parent uses the Capture suffix.　（スクロールイベントは他のイベントと同様に伝播するが、親が Capture 接尾辞を使う場合に限られる。）
- D. Scroll events travel downward from parent to child, opposite to the direction of other events.　（スクロールイベントは、他のイベントとは逆に親から子へ下向きに伝わる。）
- 正解 A（検証モデル A）
- 根拠（段落 4）：All events propagate in React except `onScroll`, which only works on the JSX tag you attach it to.
- 解説：本文では、`onScroll` 以外のすべてのイベントが伝播し、`onScroll` は取り付けた JSX タグでのみ動作するとされています。したがって、自分の要素のイベントにのみ反応し、子からのイベントには反応しないという内容が正解です。下向きに伝わるという選択肢や、Capture を使えば伝播するという選択肢は本文にありません。`e.stopPropagation()` とスクロールの関係も述べられていません。

**Q3**（vocabulary）The phrase "regardless of" in paragraph 15 is closest in meaning to ...
　段落 15 の「regardless of」に最も近い意味はどれですか。
- A. depending on
- B. as a result of
- C. in addition to
- **D. without being affected by**
- 正解 D（検証モデル D）
- 根拠（段落 15）：For example, maybe you want to log every click to analytics, regardless of the propagation logic.
- 解説：「regardless of the propagation logic」は、伝播のロジックがどうであっても(影響を受けずに)という意味です。したがって「without being affected by」が最も近い表現です。「as a result of」は原因と結果、「depending on」は条件次第という意味で、文脈に合いません。

**Q4**（purpose）Why does the author mention logging every click to analytics?
　著者はなぜすべてのクリックを分析用に記録する例を挙げていますか?
- A. To explain why onScroll events need a different approach from click events in analytics.　（分析において onScroll イベントがクリックイベントと異なる扱いを必要とする理由を説明するため。）
- B. To show that analytics code should call e.stopPropagation() in every button it tracks.　（分析用のコードは、追跡するすべてのボタンで e.stopPropagation() を呼ぶべきだと示すため。）
- C. To show that logging clicks is the usual reason for adding onClick handlers to parent elements.　（クリックのログ記録が、親要素に onClick ハンドラを追加する通常の理由であると示すため。）
- **D. To illustrate a case where a parent must see events that children have stopped from bubbling.**　（子要素がバブリングを止めたイベントでも、親が受け取る必要があるケースを示すため。）
- 正解 D（検証モデル D）
- 根拠（段落 15）：For example, maybe you want to log every click to analytics, regardless of the propagation logic.
- 解説：著者は、子要素が伝播を止めていても親で全クリックを記録したい、という例を挙げて、Capture が必要になる場面を示しています。分析コードで `e.stopPropagation()` を呼ぶという話ではなく、むしろ子が止めたイベントを受け取る話です。段落 15 は「まれなケース」と述べており、ログ記録が通常の理由だとも言っていません。`onScroll` と分析の関係は本文にありません。

### 本文と和訳

### Event propagation
　訳：イベントの伝播

(1) Event handlers will also catch events from any children your component might have. We say that an event "bubbles" or "propagates" up the tree: it starts with where the event happened, and then goes up the tree.
　訳：イベントハンドラは、コンポーネントが持つ子要素からのイベントも受け取ります。イベントは木構造を上へ「バブリング」または「伝播」すると言います。イベントは発生した場所から始まり、そこから木構造を上へ進んでいきます。

(2) Imagine a `<div>` that contains two buttons. Both the `<div>` and each button have their own `onClick` handlers. Which handlers do you think will fire when you click a button?
　訳：2つのボタンを含む `<div>` があるとします。`<div>` と各ボタンには、それぞれ独自の `onClick` ハンドラがあります。ボタンをクリックすると、どのハンドラが発火すると思いますか?

(3) If you click on either button, its `onClick` will run first, followed by the parent `<div>`'s `onClick`. So two messages will appear. If you click the `<div>` itself, only the parent `<div>`'s `onClick` will run.
　訳：どちらかのボタンをクリックすると、まずそのボタンの `onClick` が実行され、その後に親の `<div>` の `onClick` が実行されます。そのため、2つのメッセージが表示されます。`<div>` 自体をクリックした場合は、親の `<div>` の `onClick` だけが実行されます。

(4) All events propagate in React except `onScroll`, which only works on the JSX tag you attach it to.
　訳：React では、`onScroll` を除くすべてのイベントが伝播します。`onScroll` は、取り付けた JSX タグでのみ動作します。

### Stopping propagation
　訳：伝播を止める

(5) Event handlers receive an event object as their only argument. By convention, it's usually called `e`, which stands for "event". You can use this object to read information about the event.
　訳：イベントハンドラは、唯一の引数としてイベントオブジェクトを受け取ります。慣習として、これは通常 `e` と呼ばれ、「event」の略です。このオブジェクトを使って、イベントに関する情報を読み取ることができます。

(6) That event object also lets you stop the propagation.
　訳：このイベントオブジェクトを使えば、伝播を止めることもできます。

(7) When you click on a button:
　訳：ボタンをクリックすると、次のようになります。

(8) - React calls the `onClick` handler passed to `<button>`.
　訳：React は `<button>` に渡された `onClick` ハンドラを呼び出します。

(9) - That handler, defined in `Button`, does the following:
　訳：`Button` で定義されているそのハンドラは、次の処理を行います。

(10) - Calls `e.stopPropagation()`, preventing the event from bubbling further.
　訳：`e.stopPropagation()` を呼び出し、イベントがそれ以上バブリングしないようにします。

(11) - Calls the `onClick` function, which is a prop passed from the `Toolbar` component.
　訳：`Toolbar` コンポーネントから渡された prop である `onClick` 関数を呼び出します。

(12) - That function, defined in the `Toolbar` component, displays the button's own alert.
　訳：`Toolbar` コンポーネントで定義されているその関数が、そのボタン自身のアラートを表示します。

(13) - Since the propagation was stopped, the parent `<div>`'s `onClick` handler does not run.
　訳：伝播が止められたため、親の `<div>` の `onClick` ハンドラは実行されません。

(14) As a result of `e.stopPropagation()`, clicking on the buttons now only shows a single alert (from the `<button>`) rather than the two of them (from the `<button>` and the parent toolbar `<div>`). Clicking a button is not the same thing as clicking the surrounding toolbar, so stopping the propagation makes sense for this UI.
　訳：`e.stopPropagation()` の結果、ボタンをクリックしても、(`<button>` と親のツールバー `<div>` による)2つではなく、(`<button>` による)1つのアラートだけが表示されるようになります。ボタンをクリックすることは、それを取り囲むツールバーをクリックすることと同じではないため、この UI では伝播を止めるのが理にかなっています。

### Capture phase events
　訳：キャプチャフェーズのイベント

(15) In rare cases, you might need to catch all events on child elements, even if they stopped propagation. For example, maybe you want to log every click to analytics, regardless of the propagation logic. You can do this by adding `Capture` at the end of the event name:
　訳：まれに、子要素が伝播を止めたとしても、子要素のすべてのイベントを受け取る必要がある場合があります。たとえば、伝播のロジックに関係なく、すべてのクリックを分析用に記録したいことがあるかもしれません。その場合は、イベント名の末尾に `Capture` を付けることでできます。

```
<div onClickCapture={() => { /* this runs first */ }}>
  <button onClick={e => e.stopPropagation()} />
  <button onClick={e => e.stopPropagation()} />
</div>
```

(16) Each event propagates in three phases:
　訳：各イベントは3つのフェーズで伝播します。

(17) - It travels down, calling all `onClickCapture` handlers.
　訳：下へ進みながら、すべての `onClickCapture` ハンドラを呼び出します。

(18) - It runs the clicked element's `onClick` handler.
　訳：クリックされた要素の `onClick` ハンドラを実行します。

(19) - It travels upwards, calling all `onClick` handlers.
　訳：上へ進みながら、すべての `onClick` ハンドラを呼び出します。

(20) Capture events are useful for code like routers or analytics, but you probably won't use them in app code.
　訳：キャプチャイベントは、ルーターや分析のようなコードでは便利ですが、アプリのコードで使うことはおそらくないでしょう。

### 用語集

- 段落 1：catch（catch）＝(イベントを)捕捉する、受け取る
- 段落 1：bubbles（bubble）＝泡のように上の階層へ伝わっていく
- 段落 1：propagates（propagate）＝(イベントが)伝播する
- 段落 1：starts with（start with）＝〜から始まる
- 段落 2：fire（fire）＝(ハンドラやイベントが)発火する、実行される
- 段落 3：click on（click on）＝〜をクリックする
- 段落 3：followed by（followed by）＝その後に〜が続く
- 段落 4：attach（attach）＝(要素に)取り付ける、設定する
- 段落 5：By convention（by convention）＝慣習として
- 段落 5：stands for（stand for）＝〜の略である、〜を表す
- 段落 10：further（further）＝それ以上先へ
- 段落 14：As a result of（as a result of）＝〜の結果として
- 段落 14：surrounding（surrounding）＝周囲の、取り囲んでいる
- 段落 14：makes sense（make sense）＝道理にかなう、理にかなっている
- 段落 15：log（log）＝記録する、ログに残す
- 段落 15：regardless of（regardless of）＝〜に関係なく、〜にかかわらず
- 段落 16：phases（phase）＝段階、フェーズ

## 問題 2140：How React re-synchronizes your Effect（210 語）

- React 公式ドキュメント（CC-BY-4.0）・Easy・https://github.com/reactjs/react.dev/blob/main/src/content/learn/lifecycle-of-reactive-effects.md

**Q1**（main_idea）What is the main point of this section?
　このセクションの主な内容は何ですか。
- A. When `roomId` changes, React recreates the `ChatRoom` component instead of re-running its Effect.　（`roomId` が変わると、React は Effect を再実行する代わりに `ChatRoom` コンポーネントを作り直す。）
- B. When `roomId` changes, React keeps the old connection open and adds a second one for the new room.　（`roomId` が変わると、React は古い接続を開いたままにし、新しいルーム用に2つ目の接続を追加する。）
- C. When `roomId` changes, React first runs the new Effect and then cleans up the old connection.　（`roomId` が変わると、React はまず新しい Effect を実行し、その後で古い接続をクリーンアップする。）
- **D. When `roomId` changes, React first cleans up the old connection and then runs the Effect again.**　（`roomId` が変わると、React はまず古い接続をクリーンアップし、その後 Effect を再び実行する。）
- 正解 D（検証モデル D）
- 根拠（段落 1）：React needs to re-synchronize your Effect to re-connect you to a different room.
- 解説：このセクションは、`roomId` のような値が変わったときに React が Effect を再同期する流れを説明しています。まず前回の Effect のクリーンアップ関数で古い接続を切り、その後に新しい値で Effect を実行します。新しい Effect を先に実行するという選択肢は、順序が逆なので誤りです。古い接続を開いたまま2つ目を追加するという選択肢は、クリーンアップで切断するという本文に反します。コンポーネントを作り直すという選択肢は、本文では再レンダーされて Effect が再同期されると述べているので誤りです。

**Q2**（detail）According to the passage, what happens when `ChatRoom` unmounts while connected to the `"music"` room?
　本文によると、`"music"` ルームに接続している間に `ChatRoom` がアンマウントされると何が起こりますか。
- A. React keeps the connection to the music room open so the user can come back later.　（React は、ユーザーが後で戻ってこられるように music ルームへの接続を開いたままにする。）
- B. React runs the Effect body once more with the latest `roomId` before closing the connection.　（React は接続を閉じる前に、最新の `roomId` で Effect の本体をもう一度実行する。）
- C. React switches the connection back to the previously used travel room before stopping.　（React は停止する前に、接続を以前使っていた travel ルームに戻す。）
- **D. React runs the cleanup function one final time, which closes the connection to that room.**　（React はクリーンアップ関数を最後にもう一度実行し、それによってそのルームへの接続が閉じられる。）
- 正解 D（検証モデル D）
- 根拠（段落 6）：React will stop synchronizing your Effect one last time and disconnect you from the `"music"` chat room.
- 解説：段落 6 によると、`ChatRoom` がアンマウントされると、React は Effect の同期を最後にもう一度止め、music チャットルームから切断します。これはクリーンアップ関数の実行にあたります。接続を開いたままにするという選択肢は、もう接続を維持する必要はないという本文に反します。Effect の本体を再実行するという選択肢は、アンマウント時には同期を止めるだけなので誤りです。travel ルームに戻すという記述は本文にありません。

**Q3**（vocabulary）The word "averted" in paragraph 4 is closest in meaning to ...
　段落 4 の「averted」に最も近い意味はどれですか。
- A. caused
- **B. avoided**
- C. reported
- D. postponed
- 正解 B（検証モデル B）
- 根拠（段落 4）：Disaster averted!
- 解説：「Disaster averted!」は、ユーザーが選んだルームと同じルームに接続できたため、問題が起きずに済んだという意味です。「averted」は「回避した、防いだ」にあたり、「avoided」が最も近い意味です。「caused」は逆の意味になります。「postponed」は延期したという意味で、文脈に合いません。

### 本文と和訳

### How React re-synchronizes your Effect
　訳：React が Effect を再同期する仕組み

(1) Recall that your `ChatRoom` component has received a new value for its `roomId` prop. It used to be `"general"`, and now it is `"travel"`. React needs to re-synchronize your Effect to re-connect you to a different room.
　訳：`ChatRoom` コンポーネントが、`roomId` prop の新しい値を受け取ったことを思い出してください。以前は `"general"` でしたが、今は `"travel"` です。別のルームに再接続するために、React は Effect を再同期する必要があります。

(2) To stop synchronizing, React will call the cleanup function that your Effect returned after connecting to the `"general"` room. Since `roomId` was `"general"`, the cleanup function disconnects from the `"general"` room:
　訳：同期を止めるために、React は `"general"` ルームに接続した後で Effect が返したクリーンアップ関数を呼び出します。`roomId` は `"general"` だったので、クリーンアップ関数は `"general"` ルームから切断します:

```
function ChatRoom({ roomId /* "general" */ }) {
  useEffect(() => {
    const connection = createConnection(serverUrl, roomId); // Connects to the "general" room
    connection.connect();
    return () => {
      connection.disconnect(); // Disconnects from the "general" room
    };
    // ...
```

(3) Then React will run the Effect that you've provided during this render. This time, `roomId` is `"travel"` so it will start synchronizing to the `"travel"` chat room (until its cleanup function is eventually called too):
　訳：次に React は、今回のレンダーで指定された Effect を実行します。今回は `roomId` が `"travel"` なので、`"travel"` チャットルームとの同期を開始します(そのクリーンアップ関数も、最終的には呼び出されます):

```
function ChatRoom({ roomId /* "travel" */ }) {
  useEffect(() => {
    const connection = createConnection(serverUrl, roomId); // Connects to the "travel" room
    connection.connect();
    // ...
```

(4) Thanks to this, you're now connected to the same room that the user chose in the UI. Disaster averted!
　訳：これにより、ユーザーが UI で選んだルームと同じルームに接続された状態になります。大惨事は回避されました!

(5) Every time after your component re-renders with a different `roomId`, your Effect will re-synchronize. For example, let's say the user changes `roomId` from `"travel"` to `"music"`. React will again stop synchronizing your Effect by calling its cleanup function (disconnecting you from the `"travel"` room). Then it will start synchronizing again by running its body with the new `roomId` prop (connecting you to the `"music"` room).
　訳：コンポーネントが異なる `roomId` で再レンダーされるたびに、Effect は再同期されます。たとえば、ユーザーが `roomId` を `"travel"` から `"music"` に変更したとしましょう。React はまず、クリーンアップ関数を呼び出して Effect の同期を再び止めます(`"travel"` ルームから切断します)。次に、新しい `roomId` prop で Effect の本体を実行して、再び同期を開始します(`"music"` ルームに接続します)。

(6) Finally, when the user goes to a different screen, `ChatRoom` unmounts. Now there is no need to stay connected at all. React will stop synchronizing your Effect one last time and disconnect you from the `"music"` chat room.
　訳：最後に、ユーザーが別の画面に移動すると、`ChatRoom` はアンマウントされます。もう接続を維持する必要はまったくありません。React は Effect の同期を最後にもう一度止め、`"music"` チャットルームから切断します。

### 用語集

- 段落 1：Recall（recall）＝〜を思い出す、思い起こす
- 段落 1：used to（used to）＝以前は〜だった
- 段落 1：re-synchronize（re-synchronize）＝再同期する
- 段落 2：cleanup function（cleanup function）＝クリーンアップ関数(Effectが再実行・終了する前に後始末をする関数)
- 段落 2：Since（since）＝〜なので(理由を表す)
- 段落 2：disconnects from（disconnect from）＝〜から切断する
- 段落 3：provided（provide）＝(関数などを)与えた、用意した
- 段落 3：eventually（eventually）＝最終的には、いずれは
- 段落 4：Thanks to（thanks to）＝〜のおかげで
- 段落 4：averted（avert）＝(悪いことを)回避した、防いだ
- 段落 5：let's say（let's say）＝たとえば〜だとしよう
- 段落 5：body（body）＝(関数の)本体、処理内容
- 段落 6：unmounts（unmount）＝(コンポーネントが)画面から取り除かれる、アンマウントされる
- 段落 6：at all（at all）＝まったく、少しも

## 問題 2458：component（229 語）

- Vue 公式ドキュメント（CC-BY-4.0）・Easy・https://github.com/vuejs/docs/blob/main/src/glossary/index.md

**Q1**（main_idea）What is the main purpose of this passage?
　この文章の主な目的は何ですか。
- A. It compares Vue components with the components of other UI frameworks in detail.　（Vueのコンポーネントを他のUIフレームワークのコンポーネントと詳しく比較している。）
- **B. It explains what a component is in Vue and how components are defined and used.**　（Vueにおけるコンポーネントとは何か、そしてコンポーネントがどのように定義され使われるかを説明している。）
- C. It describes how the SFC compiler turns a template into a render function.　（SFCコンパイラがテンプレートをレンダー関数に変換する仕組みを説明している。）
- D. It shows how to write Single-File Components using the Options API step by step.　（Options APIを使ってシングルファイルコンポーネントを書く手順を段階的に示している。）
- 正解 B（検証モデル B）
- 根拠（段落 2）：Components are the primary mechanism provided by Vue to split a UI into smaller pieces, both to improve maintainability and to allow for code reuse.
- 解説：この節はVueのコンポーネントの意味、オブジェクトとしての定義、SFCとの関係、オプションなどを説明しており、正解はそれを要約している。他のフレームワークとの比較は段落 1 で軽く触れられるだけ、Options APIの名前の由来は補足にすぎず手順解説ではない。SFCコンパイラがテンプレートをレンダー関数に変換するとは書かれておらず、オブジェクトに変換すると述べられている。

**Q2**（detail）According to paragraph 4, what does the SFC compiler do with a `.vue` file?
　段落 4 によると、SFCコンパイラは `.vue` ファイルに対して何をしますか。
- A. It turns the `.vue` file into a class that the file exports as a named export.　（`.vue` ファイルを、名前付きエクスポートとしてエクスポートされるクラスに変換する。）
- B. It checks that every property of the component object is filled in.　（コンポーネントオブジェクトのすべてのプロパティが設定されているかを検証する。）
- **C. It turns the `.vue` file into a component object that is the file's default export.**　（`.vue` ファイルを、そのファイルのデフォルトエクスポートとなるコンポーネントオブジェクトに変換する。）
- D. It copies the `.vue` file's template into a separate render function file.　（`.vue` ファイルのテンプレートを別のレンダー関数ファイルにコピーする。）
- 正解 C（検証モデル C）
- 根拠（段落 4）：the SFC compiler will convert them into an object, which is used as the default export for the file.
- 解説：段落 4 では、SFCコンパイラが `.vue` ファイルをオブジェクトに変換し、それがファイルのデフォルトエクスポートになると述べている。クラスに変換するというのは誤りで、段落 6 でもVueは実際のJavaScriptクラスを使わないとある。別ファイルへのコピーやプロパティの検証は述べられていない。

**Q3**（vocabulary）The word "loosely" in paragraph 7 is closest in meaning to ...
　段落 7 の「loosely」に最も近い意味はどれですか。
- A. in a more complex way
- B. in a faster way
- C. in a more recent way
- **D. in a less strict way**
- 正解 D（検証モデル D）
- 根拠（段落 7）：The term component can also be used more loosely to refer to component instances.
- 解説：「more loosely」は厳密な定義にこだわらず、ゆるい意味で使うこと。ここでは「コンポーネント」という語が、本来の定義だけでなくコンポーネントのインスタンスを指すのにも使われるという意味なので、「less strict」が最も近い。「more complex」「faster」「more recent」は複雑さ・速さ・新しさの意味で、定義の厳しさをゆるめるという文脈に合いません。

### 本文と和訳

### component
　訳：component(コンポーネント)

(1) The term component is not unique to Vue. It is common to many UI frameworks. It describes a chunk of the UI, such as a button or checkbox. Components can also be combined to form larger components.
　訳：コンポーネントという用語はVue固有のものではありません。多くのUIフレームワークで一般的に使われています。ボタンやチェックボックスのような、UIのひとまとまりの部分を表します。コンポーネントを組み合わせて、より大きなコンポーネントを作ることもできます。

(2) Components are the primary mechanism provided by Vue to split a UI into smaller pieces, both to improve maintainability and to allow for code reuse.
　訳：コンポーネントは、保守性を高め、コードの再利用を可能にするために、UIをより小さな部品に分割するVueの主要な仕組みです。

(3) A Vue component is an object. All properties are optional, but either a template or render function is required for the component to render. For example, the following object would be a valid component:
　訳：Vueのコンポーネントはオブジェクトです。すべてのプロパティは省略可能ですが、コンポーネントがレンダリングされるには、テンプレートかレンダー関数のどちらかが必要です。たとえば、次のオブジェクトは有効なコンポーネントになります。

```
const HelloWorldComponent = {
  render() {
    return 'Hello world!'
  }
}
```

(4) In practice, most Vue applications are written using Single-File Components (`.vue` files). While these components may not appear to be objects at first glance, the SFC compiler will convert them into an object, which is used as the default export for the file. From an external perspective, a `.vue` file is just an ES module that exports a component object.
　訳：実際には、ほとんどのVueアプリケーションはシングルファイルコンポーネント(`.vue` ファイル)を使って書かれます。これらのコンポーネントは一見するとオブジェクトには見えないかもしれませんが、SFCコンパイラがそれをオブジェクトに変換し、そのオブジェクトがファイルのデフォルトエクスポートとして使われます。外部から見ると、`.vue` ファイルはコンポーネントオブジェクトをエクスポートするただのESモジュールです。

(5) The properties of a component object are usually referred to as options. This is where the Options API gets its name.
　訳：コンポーネントオブジェクトのプロパティは、通常オプションと呼ばれます。Options APIという名前はここに由来しています。

(6) The options for a component define how instances of that component should be created. Components are conceptually similar to classes, though Vue doesn't use actual JavaScript classes to define them.
　訳：コンポーネントのオプションは、そのコンポーネントのインスタンスをどのように作成するかを定義します。コンポーネントは概念的にはクラスに似ていますが、Vueはコンポーネントを定義するのに実際のJavaScriptクラスを使っているわけではありません。

(7) The term component can also be used more loosely to refer to component instances.
　訳：コンポーネントという用語は、もう少しゆるい意味で、コンポーネントのインスタンスを指すのにも使われることがあります。

(8) The word 'component' also features in several other terms.
　訳：「コンポーネント」という語は、他のいくつかの用語にも含まれています。

### 用語集

- 段落 1：chunk（chunk）＝(UIなどの)ひとまとまりの部分
- 段落 1：combined（combine）＝組み合わされる、結合される
- 段落 2：primary（primary）＝主要な、第一の
- 段落 2：mechanism（mechanism）＝仕組み、機構
- 段落 2：split（split）＝分割する
- 段落 2：maintainability（maintainability）＝保守性、メンテナンスのしやすさ
- 段落 3：optional（optional）＝任意の、省略可能な
- 段落 4：In practice（in practice）＝実際には
- 段落 4：at first glance（at first glance）＝一見したところ
- 段落 4：perspective（perspective）＝視点、観点
- 段落 5：referred to as（refer to ... as）＝〜と呼ばれる
- 段落 6：conceptually（conceptually）＝概念的に
- 段落 7：loosely（loosely）＝厳密でなく、ゆるい意味で
- 段落 8：features in（feature in）＝(用語などの中に)登場する、含まれる

## 問題 2459：composable（206 語）

- Vue 公式ドキュメント（CC-BY-4.0）・Normal・https://github.com/vuejs/docs/blob/main/src/glossary/index.md

**Q1**（main_idea）What does the passage mainly say a composable is?
　この文章は、コンポーザブルとは何だと主に述べていますか。
- A. It is a special reactive object that a component must return from its setup function.　（コンポーネントがsetup関数から必ず返さなければならない特別なリアクティブオブジェクトである。）
- B. It is a new built-in Vue feature that replaces the Composition API for sharing logic.　（ロジックを共有するためにComposition APIに取って代わる、Vueの新しい組み込み機能である。）
- **C. It is a usage pattern built on the Composition API, not a distinct Vue feature.**　（Composition APIの上に成り立つ使い方のパターンであり、Vueの独立した機能ではない。）
- D. It is a naming convention that lets any JavaScript utility function be called a composable.　（どんなJavaScriptのユーティリティ関数でもコンポーザブルと呼べるようにする命名規則である。）
- 正解 C（検証モデル C）
- 根拠（段落 1）：It isn't a separate feature of Vue, it's just a way of using the framework's Composition API.
- 解説：段落 1 で、コンポーザブルはVueの独立した機能ではなく、Composition APIの使い方にすぎないと述べられています。「Composition APIに取って代わる新機能」というのは、「独立した機能ではない」という本文と矛盾します。「命名規則」については、段落 7 で単なる命名規則ではないと明確に否定されています。「リアクティブオブジェクトを返す」については、段落 6 で通常はリアクティブではないプレーンなオブジェクトを返すとされています。

**Q2**（detail）According to the passage, when is a composable expected to be called?
　この文章によると、コンポーザブルはいつ呼び出されることが想定されていますか。
- **A. It should run synchronously while the component is being set up, linking it to that component.**　（コンポーネントのセットアップ中に同期的に実行されるべきで、それによってそのコンポーネントと結び付けられる。）
- B. It should run during the component's template rendering, so that its returned refs update the view.　（コンポーネントのテンプレートのレンダリング中に実行されるべきで、それによって返されたrefがビューを更新する。）
- C. It should run asynchronously after the component has mounted, once the component context is ready.　（コンポーネントがマウントされた後、コンポーネントのコンテキストが準備できてから非同期に実行されるべきである。）
- D. It should run at the application's entry point, before any component context has been created.　（コンポーネントのコンテキストが作られる前の、アプリケーションのエントリーポイントで実行されるべきである。）
- 正解 A（検証モデル A）
- 根拠（段落 5）：The function is typically expected to be called during the synchronous execution of a component's `setup()` function (or, equivalently, during the execution of a `<script setup>` block).
- 解説：段落 5 によると、コンポーザブルは通常、コンポーネントの `setup()`(または `<script setup>`)の同期的な実行中に呼び出されることが想定されており、これによって呼び出しが現在のコンポーネントのコンテキストに結び付けられます。「マウント後に非同期で」「アプリケーションのエントリーポイントで」「テンプレートのレンダリング中に」といった選択肢は、いずれも本文の内容と食い違います。

**Q3**（vocabulary）The word "qualifies" in paragraph 7 is closest in meaning to ...
　段落 7 の「qualifies」に最も近い意味はどれですか。
- A. is allowed to be renamed with that prefix
- B. is required to be imported under that label
- C. is fast enough to be used in that pattern
- **D. meets the conditions to be called by that name**
- 正解 D（検証モデル D）
- 根拠（段落 7）：As with many patterns, there can be some disagreement about whether specific code qualifies for the label.
- 解説：「qualifies for the label」は、あるコードが「コンポーザブル」というラベルで呼ぶ条件を満たすかどうか、という意味です。続く文でも、Composition APIを使わない関数などは「おそらくコンポーザブルではない」と、条件を基準に判断しています。「renamed with that prefix」は名前の付け替え、「imported under that label」は import の仕方、「fast enough」は速さの話で、コンポーザブルと呼べる条件を満たすかという段落 7 の内容に合いません。

### 本文と和訳

### composable
　訳：composable(コンポーザブル)

(1) The term composable describes a common usage pattern in Vue. It isn't a separate feature of Vue, it's just a way of using the framework's Composition API.
　訳：composable という用語は、Vueでよく使われる使用パターンを表します。これはVueの独立した機能ではなく、フレームワークのComposition APIを使う一つの方法にすぎません。

(2) - A composable is a function.
　訳：コンポーザブルは関数です。

(3) - Composables are used to encapsulate and reuse stateful logic.
　訳：コンポーザブルは、ステートフルなロジックをカプセル化して再利用するために使われます。

(4) - The function name usually begins with `use`, so that other developers know it's a composable.
　訳：関数名は通常 `use` で始まり、他の開発者がそれがコンポーザブルだと分かるようになっています。

(5) - The function is typically expected to be called during the synchronous execution of a component's `setup()` function (or, equivalently, during the execution of a `<script setup>` block). This ties the invocation of the composable to the current component context, e.g. via calls to `provide()`, `inject()` or `onMounted()`.
　訳：この関数は通常、コンポーネントの `setup()` 関数の同期的な実行中(同じ意味で、`<script setup>` ブロックの実行中)に呼び出されることが想定されています。これにより、コンポーザブルの呼び出しが現在のコンポーネントのコンテキストに結び付けられます。たとえば `provide()`、`inject()`、`onMounted()` の呼び出しを通じてです。

(6) - Composables typically return a plain object, not a reactive object. This object usually contains refs and functions and is expected to be destructured within the calling code.
　訳：コンポーザブルは通常、リアクティブなオブジェクトではなく、プレーンなオブジェクトを返します。このオブジェクトには通常 ref や関数が含まれ、呼び出し側のコードで分割代入されることが想定されています。

(7) As with many patterns, there can be some disagreement about whether specific code qualifies for the label. Not all JavaScript utility functions are composables. If a function doesn't use the Composition API then it probably isn't a composable. If it doesn't expect to be called during the synchronous execution of `setup()` then it probably isn't a composable. Composables are specifically used to encapsulate stateful logic, they are not just a naming convention for functions.
　訳：多くのパターンと同様に、特定のコードがその呼び名に当てはまるかどうかについては、意見が分かれることがあります。すべてのJavaScriptのユーティリティ関数がコンポーザブルというわけではありません。Composition APIを使っていない関数は、おそらくコンポーザブルではありません。`setup()` の同期的な実行中に呼び出されることを想定していない関数も、おそらくコンポーザブルではありません。コンポーザブルは、ステートフルなロジックをカプセル化するために特に使われるものであり、単なる関数の命名規則ではありません。

(8) See Guide - Composables for more details about writing composables.
　訳：コンポーザブルの書き方の詳細については、ガイドの「Composables」を参照してください。

### 用語集

- 段落 1：composable（composable）＝コンポーザブル(Vueでステートフルなロジックを再利用するための関数のパターン)
- 段落 3：encapsulate（encapsulate）＝カプセル化する、ひとまとめにして内部に包み込む
- 段落 3：stateful（stateful）＝状態を持つ
- 段落 4：begins with（begin with）＝〜で始まる
- 段落 5：synchronous（synchronous）＝同期的な
- 段落 5：equivalently（equivalently）＝同等に、言い換えれば
- 段落 5：invocation（invocation）＝(関数の)呼び出し
- 段落 6：plain object（plain object）＝プレーンなオブジェクト(特別な仕組みを持たない通常のオブジェクト)
- 段落 6：destructured（destructure）＝分割代入で取り出される
- 段落 7：disagreement（disagreement）＝意見の相違
- 段落 7：qualifies（qualify）＝(条件を満たして)資格がある、該当する
- 段落 7：utility functions（utility function）＝ユーティリティ関数(汎用的な補助関数)
- 段落 7：naming convention（naming convention）＝命名規則

## 問題 2466：reactivity（236 語）

- Vue 公式ドキュメント（CC-BY-4.0）・Easy・https://github.com/vuejs/docs/blob/main/src/glossary/index.md

**Q1**（main_idea）What is the main purpose of this passage?
　この文章の主な目的は何ですか。
- A. It explains how Vue's Reactivity API depends on components to track data changes.　（Vueのリアクティビティ APIがデータの変化を追跡するためにコンポーネントに依存していることを説明している。）
- **B. It explains how Vue reacts to data changes by tracking property access at runtime.**　（Vueが実行時にプロパティアクセスを追跡することでデータの変化に反応する仕組みを説明している。）
- C. It explains how Vue finds dependencies by statically analyzing code before it runs.　（Vueが実行前にコードを静的解析して依存関係を見つける仕組みを説明している。）
- D. It lists the types of ref that Vue provides, mainly for use in templates.　（主にテンプレートで使うために、Vueが提供するrefの種類を一覧で示している。）
- 正解 B（検証モデル B）
- 根拠（段落 4）：Instead, Vue's reactivity system tracks property access at runtime.
- 解説：この文章は、リアクティビティの概念と、Vueのリアクティビティシステムが実行時にプロパティアクセスを追跡するという仕組み、そしてそれを公開するReactivity APIを説明しています。「実行前のコードの静的解析」は、Vueが採用していないと段落 3 で明記されています。「コンポーネントに依存する」は、段落 5 で「コンポーネントとは独立して使える」とあるため誤りです。refの種類は最後の段落で触れられるだけで、主題ではなく、またテンプレート用のrefは別項目だと段落 7 で述べられています。

**Q2**（detail）According to the passage, how does Vue's reactivity system learn which properties are in use?
　この文章によると、Vueのリアクティビティシステムはどのプロパティが使われているかをどのように把握しますか。
- A. It examines the source code ahead of time to work out what depends on what.　（事前にソースコードを調べて、何が何に依存しているかを割り出す。）
- **B. It observes each property being accessed while the application is running.**　（アプリケーションの実行中に、各プロパティがアクセスされるのを監視する。）
- C. It uses Proxy wrappers for objects, but avoids getter/setter functions for properties.　（オブジェクトにはProxy wrappersを使うが、プロパティのgetter/setter関数は使わない。）
- D. It asks developers to register each property's dependencies manually inside the component.　（開発者に、コンポーネント内で各プロパティの依存関係を手動で登録させる。）
- 正解 B（検証モデル B）
- 根拠（段落 4）：Instead, Vue's reactivity system tracks property access at runtime.
- 解説：段落 4 によると、Vueは実行時にプロパティアクセスを追跡します。コードを事前に静的解析する方式は、段落 3 でVueが採用していないとされています。段落 4 ではProxy wrappersとgetter/setter関数の両方を使うと述べられているので、getter/setterを避けるという選択肢は誤りです。依存関係を手動で登録するという記述は文章にありません。

**Q3**（vocabulary）The word "employ" in paragraph 3 is closest in meaning to ...
　段落 3 の「employ」に最も近い意味はどれですか。
- A. improve
- **B. use**
- C. describe
- D. remove
- 正解 B（検証モデル B）
- 根拠（段落 3）：However, Vue doesn't employ that form of reactivity system.
- 解説：「Vue doesn't employ that form of reactivity system」は「Vueはその形式のリアクティビティシステムを使っていない」という意味で、「employ」は「use(使う、採用する)」に近い意味です。次の段落で、Vueが代わりに使っている方式が説明されています。「improve」（改良する）・「describe」（説明する）・「remove」（取り除く）では、Vue がその方式を採っていないという文の意味になりません。

### 本文と和訳

### reactivity
　訳：リアクティビティ

(1) In general, reactivity refers to the ability to automatically perform actions in response to data changes. For example, updating the DOM or making a network request when a data value changes.
　訳：一般に、リアクティビティとは、データの変化に応じて自動的に処理を実行する能力のことを指します。たとえば、データの値が変わったときにDOMを更新したり、ネットワークリクエストを行ったりすることです。

(2) In a Vue context, reactivity is used to describe a collection of features. Those features combine to form a reactivity system, which is exposed via the Reactivity API.
　訳：Vueの文脈では、リアクティビティは一連の機能をまとめて指す言葉として使われます。これらの機能が組み合わさってリアクティビティシステムを形成し、Reactivity APIを通じて公開されています。

(3) There are various different ways that a reactivity system could be implemented. For example, it could be done by static analysis of code to determine its dependencies. However, Vue doesn't employ that form of reactivity system.
　訳：リアクティビティシステムの実装方法にはさまざまなものがあります。たとえば、コードを静的解析して依存関係を判断する方法もあります。しかし、Vueはそのような形式のリアクティビティシステムを採用していません。

(4) Instead, Vue's reactivity system tracks property access at runtime. It does this using both Proxy wrappers and getter/setter functions for properties.
　訳：代わりに、Vueのリアクティビティシステムは実行時にプロパティアクセスを追跡します。そのために、Proxy wrappersと、プロパティ用のgetter/setter関数の両方を使っています。

### Reactivity API
　訳：Reactivity API

(5) The Reactivity API is a collection of core Vue functions related to reactivity. These can be used independently of components. It includes functions such as `ref()`, `reactive()`, `computed()`, `watch()` and `watchEffect()`.
　訳：Reactivity APIは、リアクティビティに関連するVueの中核的な関数の集まりです。これらはコンポーネントとは独立して使うことができます。`ref()`、`reactive()`、`computed()`、`watch()`、`watchEffect()`などの関数が含まれます。

(6) The Reactivity API is a subset of the Composition API.
　訳：Reactivity APIはComposition APIのサブセットです。

### ref
　訳：ref

(7) > This entry is about the use of `ref` for reactivity. For the `ref` attribute used in templates, see template ref instead.
　訳：この項目は、リアクティビティのための`ref`の使い方について説明しています。テンプレートで使われる`ref`属性については、代わりにtemplate refを参照してください。

(8) A `ref` is part of Vue's reactivity system. It is an object with a single reactive property, called `value`.
　訳：`ref`はVueのリアクティビティシステムの一部です。`value`と呼ばれる、単一のリアクティブなプロパティを持つオブジェクトです。

(9) There are various different types of ref. For example, refs can be created using `ref()`, `shallowRef()`, `computed()`, and `customRef()`. The function `isRef()` can be used to check whether an object is a ref, and `isReadonly()` can be used to check whether the ref allows the direct reassignment of its value.
　訳：refにはさまざまな種類があります。たとえば、refは`ref()`、`shallowRef()`、`computed()`、`customRef()`を使って作成できます。関数`isRef()`はオブジェクトがrefかどうかを確認するために使え、`isReadonly()`はrefが値の直接の再代入を許可しているかどうかを確認するために使えます。

### 用語集

- 段落 1：reactivity（reactivity）＝リアクティビティ(データの変化に自動で反応する性質)
- 段落 1：refers to（refer to）＝〜を指す、〜を意味する
- 段落 1：in response to（in response to）＝〜に応じて、〜に反応して
- 段落 2：collection（collection）＝(機能などの)まとまり、集合
- 段落 2：exposed（expose）＝(機能などが)公開されている、利用できるようになっている
- 段落 3：static analysis（static analysis）＝静的解析(コードを実行せずに調べること)
- 段落 3：dependencies（dependency）＝依存関係(あるデータや処理が頼っている対象)
- 段落 3：employ（employ）＝(方法などを)採用する、用いる
- 段落 4：at runtime（at runtime）＝実行時に
- 段落 4：wrappers（wrapper）＝ラッパー(元のオブジェクトを包んで機能を追加するもの)
- 段落 5：independently of（independently of）＝〜とは無関係に、〜に依存せずに
- 段落 6：subset（subset）＝部分集合、一部
- 段落 9：reassignment（reassignment）＝再代入

## 問題 2482：Fallthrough Attributes（216 語）

- Vue 公式ドキュメント（CC-BY-4.0）・Easy・https://github.com/vuejs/docs/blob/main/src/guide/components/attrs.md

**Q1**（detail）According to the passage, what is a fallthrough attribute?
　本文によると、フォールスルー属性とは何ですか。
- A. It is a `class` or `style` value that the parent component must declare in the child's emits.　（親コンポーネントが子のemitsで宣言しなければならない `class` または `style` の値である。）
- B. It is an event listener that only runs when the component has more than one root element.　（コンポーネントにルート要素が複数ある場合にだけ実行されるイベントリスナーである。）
- C. It is an attribute that a component declares in its props and then passes down to each of its child components.　（コンポーネントがpropsで宣言し、その後それぞれの子コンポーネントへ渡す属性である。）
- **D. It is an attribute or event listener passed to a component without being declared in its props or emits.**　（コンポーネントに渡されるが、そのpropsやemitsには宣言されていない属性またはイベントリスナーである。）
- 正解 D（検証モデル D）
- 根拠（段落 2）：A "fallthrough attribute" is an attribute or `v-on` event listener that is passed to a component, but is not explicitly declared in the receiving component's props or emits.
- 解説：段落 2 では、フォールスルー属性は、受け取るコンポーネントのpropsやemitsに明示的に宣言されないまま渡される属性または `v-on` リスナーと定義されています。propsで宣言する属性だという選択肢は、宣言されていない点と矛盾します。ルート要素が複数の場合に限るという選択肢も、段落 3 の単一ルート要素の場合の説明と合いません。親が子のemitsで宣言する必要があるという選択肢も誤りです。

**Q2**（detail）A parent passes `class="large"` to `<MyButton>`, whose root element is `<button class="btn">`. What happens to the classes?
　親が `class="large"` を `<MyButton>` に渡し、そのルート要素が `<button class="btn">` である場合、クラスはどうなりますか。
- A. The child's `btn` class is kept and the parent's `large` class is ignored.　（子の `btn` クラスは保持され、親の `large` クラスは無視される。）
- B. The parent's `large` value replaces the `btn` class that the child already defined.　（親の `large` の値が、子がすでに定義していた `btn` クラスを置き換える。）
- C. Vue reports an error because the root element already has a `class` attribute.　（ルート要素にすでに `class` 属性があるため、Vueがエラーを報告する。）
- **D. The two values are combined, so the root element gets both `btn` and `large`.**　（2つの値が結合され、ルート要素には `btn` と `large` の両方が付く。）
- 正解 D（検証モデル D）
- 根拠（段落 7）：If the child component's root element already has existing `class` or `style` attributes, it will be merged with the `class` and `style` values that are inherited from the parent.
- 解説：段落 7 と 8 によると、子のルート要素にすでに `class` がある場合は親から継承した値とマージされ、結果は `class="btn large"` になります。置き換えられるという選択肢や、親の値が無視されるという選択肢は、この結果と矛盾します。エラーになるという記述も本文にはありません。

**Q3**（inference）What happens if the native `<button>` in `<MyButton>` already has a `click` listener and the parent adds `@click="onClick"`?
　`<MyButton>` 内のネイティブの `<button>` にすでに `click` リスナーがあり、親が `@click="onClick"` を追加した場合、どうなりますか。
- A. Only the existing listener runs, because the parent's listener cannot be added to a root element.　（親のリスナーはルート要素に追加できないため、既存のリスナーだけが実行される。）
- B. The parent's `onClick` method runs first, and the existing listener runs only on the next click.　（親の `onClick` メソッドが先に実行され、既存のリスナーは次のクリックで初めて実行される。）
- C. The `onClick` method runs once, and the existing listener on the native `<button>` is discarded.　（`onClick` メソッドが1回実行され、ネイティブの `<button>` にすでにあるリスナーは破棄される。）
- **D. Both the existing listener and the parent's `onClick` method are triggered when the button is clicked.**　（ボタンがクリックされると、既存のリスナーと親の `onClick` メソッドの両方が発火する。）
- 正解 D（検証モデル D）
- 根拠（段落 10）：If the native `<button>` already has a `click` listener bound with `v-on`, then both listeners will trigger.
- 解説：段落 10 によると、ネイティブの `<button>` にすでに `v-on` で `click` リスナーがある場合でも、親から継承されたリスナーと既存のリスナーの両方が発火します。既存のリスナーが破棄される、または親のリスナーが追加できないという選択肢は本文と矛盾します。実行順が次のクリックになるという記述もありません。

### 本文と和訳

### Fallthrough Attributes
　訳：フォールスルー属性

(1) > This page assumes you've already read the Components Basics. Read that first if you are new to components.
　訳：このページは、Components Basics をすでに読んでいることを前提としています。コンポーネントを初めて使う場合は、先にそちらを読んでください。

### Attribute Inheritance
　訳：属性の継承

(2) A "fallthrough attribute" is an attribute or `v-on` event listener that is passed to a component, but is not explicitly declared in the receiving component's props or emits. Common examples of this include `class`, `style`, and `id` attributes.
　訳：「フォールスルー属性」とは、コンポーネントに渡されるものの、受け取る側のコンポーネントの props や emits に明示的に宣言されていない属性、または `v-on` イベントリスナーのことです。一般的な例には、`class`、`style`、`id` 属性があります。

(3) When a component renders a single root element, fallthrough attributes will be automatically added to the root element's attributes. For example, given a `<MyButton>` component with the following template:
　訳：コンポーネントが単一のルート要素をレンダリングする場合、フォールスルー属性は自動的にルート要素の属性に追加されます。たとえば、次のようなテンプレートを持つ `<MyButton>` コンポーネントがあるとします。

```
<!-- template of <MyButton> -->
<button>Click Me</button>
```

(4) And a parent using this component with:
　訳：そして、親がこのコンポーネントを次のように使用します。

```
<MyButton class="large" />
```

(5) The final rendered DOM would be:
　訳：最終的にレンダリングされる DOM は次のようになります。

```
<button class="large">Click Me</button>
```

(6) Here, `<MyButton>` did not declare `class` as an accepted prop. Therefore, `class` is treated as a fallthrough attribute and automatically added to `<MyButton>`'s root element.
　訳：ここでは、`<MyButton>` は `class` を受け付ける props として宣言していません。そのため、`class` はフォールスルー属性として扱われ、`<MyButton>` のルート要素に自動的に追加されます。

### `class` and `style` Merging
　訳：`class` と `style` のマージ

(7) If the child component's root element already has existing `class` or `style` attributes, it will be merged with the `class` and `style` values that are inherited from the parent. Suppose we change the template of `<MyButton>` in the previous example to:
　訳：子コンポーネントのルート要素にすでに `class` 属性や `style` 属性がある場合、それらは親から継承された `class` と `style` の値とマージされます。前の例の `<MyButton>` のテンプレートを次のように変更したとします。

```
<!-- template of <MyButton> -->
<button class="btn">Click Me</button>
```

(8) Then the final rendered DOM would now become:
　訳：すると、最終的にレンダリングされる DOM は次のようになります。

```
<button class="btn large">Click Me</button>
```

### `v-on` Listener Inheritance
　訳：`v-on` リスナーの継承

(9) The same rule applies to `v-on` event listeners:
　訳：同じルールが `v-on` イベントリスナーにも適用されます。

```
<MyButton @click="onClick" />
```

(10) The `click` listener will be added to the root element of `<MyButton>`, i.e. the native `<button>` element. When the native `<button>` is clicked, it will trigger the `onClick` method of the parent component. If the native `<button>` already has a `click` listener bound with `v-on`, then both listeners will trigger.
　訳：`click` リスナーは `<MyButton>` のルート要素、つまりネイティブの `<button>` 要素に追加されます。ネイティブの `<button>` がクリックされると、親コンポーネントの `onClick` メソッドが呼び出されます。ネイティブの `<button>` にすでに `v-on` でバインドされた `click` リスナーがある場合は、両方のリスナーが発火します。

### 用語集

- 段落 2：fallthrough attribute（fallthrough attribute）＝フォールスルー属性(propsやemitsとして宣言されずにコンポーネントへ渡された属性やイベントリスナー)
- 段落 2：explicitly（explicitly）＝明示的に
- 段落 2：declared（declare）＝宣言された
- 段落 2：receiving（receiving）＝受け取る側の
- 段落 3：renders（render）＝描画する、レンダリングする
- 段落 3：root element（root element）＝ルート要素(テンプレートの最上位の要素)
- 段落 3：given（given）＝〜があるとすると、〜の場合
- 段落 6：treated as（treat as）＝〜として扱われる
- 段落 7：merged with（merge with）＝〜と統合される、結合される
- 段落 7：inherited from（inherit from）＝〜から継承された
- 段落 7：Suppose（suppose）＝仮に〜としよう
- 段落 10：i.e.（i.e.）＝すなわち、つまり
- 段落 10：trigger（trigger）＝(処理などを)発火させる、起動する
- 段落 10：bound with（bind with）＝〜でバインドされた、紐づけられた

## 問題 2512：Side Effects（237 語）

- Vue 公式ドキュメント（CC-BY-4.0）・Normal・https://github.com/vuejs/docs/blob/main/src/guide/reusability/composables.md

**Q1**（detail）According to the passage, why should DOM-specific side effects be performed in post-mount lifecycle hooks in an SSR application?
　本文によると、SSRアプリケーションでDOM固有の副作用をマウント後のライフサイクルフックで実行すべきなのはなぜですか。
- A. They remove event listeners automatically, so DOM code never leaks memory after unmounting.　（それらはイベントリスナーを自動的に削除するため、DOM関連のコードはアンマウント後にメモリリークを起こすことがない。）
- B. They run on the server during rendering, so the DOM is prepared before the page is sent.　（それらはレンダリング中にサーバー上で実行されるため、ページが送られる前にDOMが準備される。）
- **C. They run exclusively on the client side, so the code can safely use the DOM.**　（それらはクライアント側でのみ実行されるため、コードは安全にDOMを使える。）
- D. They run on both server and browser, so DOM code must check the environment first.　（それらはサーバーとブラウザの両方で実行されるため、DOM関連のコードは最初に環境を確認しなければならない。）
- 正解 C（検証モデル C）
- 根拠（段落 2）：These hooks are only called in the browser, so you can be sure that code inside them has access to the DOM.
- 解説：段落 2 では、`onMounted()` のようなフックはブラウザでのみ呼ばれるため、その中のコードはDOMにアクセスできると述べています。サーバー上で実行されるという選択肢や、サーバーとブラウザの両方で実行されるという選択肢は、この内容と矛盾します。リスナーを自動で削除するという選択肢は、フックの役割についての記述ではありません。リスナーの削除は `onUnmounted()` で行うと段落 3 に書かれています。

**Q2**（detail）Why does the passage say composables must be called in `<script setup>` or the `setup()` hook?
　本文は、コンポーザブルを `<script setup>` または `setup()` フック内で呼ぶ必要があるのはなぜだと述べていますか。
- A. Those contexts are the only places where the DOM can be accessed, so side effects run correctly there.　（それらのコンテキストはDOMにアクセスできる唯一の場所であるため、副作用が正しく実行される。）
- B. Vue compiles composables ahead of time in those contexts, so lifecycle hooks no longer need to be registered.　（それらのコンテキストではVueがコンポーザブルを事前にコンパイルするため、ライフサイクルフックを登録する必要がなくなる。）
- C. Composables run asynchronously in those contexts, so watchers can be disposed after the instance unmounts.　（それらのコンテキストではコンポーザブルが非同期で実行されるため、インスタンスのアンマウント後にウォッチャーを破棄できる。）
- **D. Vue can tell which component is currently active there, so hooks and watchers can be attached to it.**　（そこではVueが現在アクティブなコンポーネントを判別できるため、フックやウォッチャーをそれに紐づけられる。）
- 正解 D（検証モデル D）
- 根拠（段落 5）：These restrictions are important because these are the contexts where Vue is able to determine the current active component instance.
- 解説：段落 5 と段落 6・7 によると、これらのコンテキストではVueが現在アクティブなコンポーネントインスタンスを判別でき、それがあるからこそライフサイクルフックの登録やウォッチャーの紐づけができます。事前コンパイルでフック登録が不要になるという記述はありません。DOMにアクセスできる唯一の場所という説明は段落 2 のSSRの話と混同した内容です。また、非同期で実行されるとは書かれておらず、段落 4 では同期的に呼ぶことが求められています。

**Q3**（vocabulary）The word "disposed" in paragraph 7 is closest in meaning to ...
　段落 7 の「disposed」に最も近い意味はどれですか。
- A. paused temporarily until the component becomes visible again
- B. updated with the latest reactive values
- C. copied to a different component instance
- **D. discarded once they are no longer needed**
- 正解 D（検証モデル D）
- 根拠（段落 7）：Watchers can be linked to it, so that they can be disposed when the instance is unmounted to prevent memory leaks.
- 解説：「disposed」は、インスタンスがアンマウントされるときにウォッチャーが破棄されることを指し、メモリリークを防ぐ目的と合っています。一時停止、別インスタンスへのコピー、値の更新では、メモリリークの防止という文脈に合いません。

### 本文と和訳

### Side Effects
　訳：副作用

(1) It is OK to perform side effects (e.g. adding DOM event listeners or fetching data) in composables, but pay attention to the following rules:
　訳：コンポーザブル内で副作用(たとえばDOMイベントリスナーの追加やデータの取得)を実行しても問題ありませんが、次のルールに注意してください。

(2) - If you are working on an application that uses Server-Side Rendering (SSR), make sure to perform DOM-specific side effects in post-mount lifecycle hooks, e.g. `onMounted()`. These hooks are only called in the browser, so you can be sure that code inside them has access to the DOM.
　訳：サーバーサイドレンダリング(SSR)を使うアプリケーションに取り組んでいる場合は、DOM固有の副作用を `onMounted()` などのマウント後のライフサイクルフックで必ず実行してください。これらのフックはブラウザでのみ呼ばれるため、その中のコードはDOMにアクセスできると確信できます。

(3) - Remember to clean up side effects in `onUnmounted()`. For example, if a composable sets up a DOM event listener, it should remove that listener in `onUnmounted()` as we have seen in the `useMouse()` example. It can be a good idea to use a composable that automatically does this for you, like the `useEventListener()` example.
　訳：副作用は `onUnmounted()` で必ずクリーンアップしてください。たとえば、コンポーザブルがDOMイベントリスナーを設定する場合は、`useMouse()` の例で見たように、`onUnmounted()` でそのリスナーを削除する必要があります。`useEventListener()` の例のように、これを自動的に行ってくれるコンポーザブルを使うのも良い方法です。

### Usage Restrictions
　訳：使用上の制限

(4) Composables should only be called in `<script setup>` or the `setup()` hook. They should also be called synchronously in these contexts. In some cases, you can also call them in lifecycle hooks like `onMounted()`.
　訳：コンポーザブルは `<script setup>` または `setup()` フック内でのみ呼び出すべきです。また、これらのコンテキスト内で同期的に呼び出す必要があります。場合によっては、`onMounted()` のようなライフサイクルフック内で呼び出すこともできます。

(5) These restrictions are important because these are the contexts where Vue is able to determine the current active component instance. Access to an active component instance is necessary so that:
　訳：これらの制限が重要なのは、これらがVueが現在アクティブなコンポーネントインスタンスを判別できるコンテキストだからです。アクティブなコンポーネントインスタンスにアクセスできることは、次のために必要です。

(6) - Lifecycle hooks can be registered to it.
　訳：ライフサイクルフックをそれに登録できる。

(7) - Watchers can be linked to it, so that they can be disposed when the instance is unmounted to prevent memory leaks.
　訳：ウォッチャーをそれに紐づけることで、インスタンスがアンマウントされるときにウォッチャーを破棄し、メモリリークを防げる。

(8) `<script setup>` is the only place where you can call composables after using `await`. The compiler automatically restores the active instance context for you after the async operation.
　訳：`<script setup>` は、`await` を使った後でもコンポーザブルを呼び出せる唯一の場所です。コンパイラが、非同期処理の後にアクティブなインスタンスのコンテキストを自動的に復元してくれます。

### 用語集

- 段落 1：side effects（side effect）＝副作用(関数の外部の状態を変える処理)
- 段落 1：event listeners（event listener）＝イベントリスナー(イベント発生時に呼ばれる関数)
- 段落 1：pay attention to（pay attention to）＝〜に注意を払う
- 段落 2：working on（work on）＝〜に取り組む、〜を開発している
- 段落 2：make sure（make sure）＝必ず〜するようにする
- 段落 2：lifecycle hooks（lifecycle hook）＝ライフサイクルフック(コンポーネントの特定の段階で呼ばれる関数)
- 段落 3：clean up（clean up）＝後始末をする、不要なものを片付ける
- 段落 3：sets up（set up）＝設定する、セットアップする
- 段落 4：synchronously（synchronously）＝同期的に(awaitなどを挟まず順に実行されるように)
- 段落 5：restrictions（restriction）＝制限、制約
- 段落 5：determine（determine）＝特定する、判別する
- 段落 6：registered（register）＝登録する
- 段落 7：Watchers（watcher）＝ウォッチャー(値の変化を監視して処理を行う仕組み)
- 段落 7：disposed（dispose）＝破棄される、処分される
- 段落 7：memory leaks（memory leak）＝メモリリーク
- 段落 8：restores（restore）＝元の状態に戻す、復元する

## 問題 2465：provide / inject（202 語）

- Vue 公式ドキュメント（CC-BY-4.0）・Easy・https://github.com/vuejs/docs/blob/main/src/glossary/index.md

**Q1**（detail）According to paragraph 2, how does `provide` / `inject` differ from passing props?
　段落 2 によると、`provide` / `inject` は props を渡す場合とどう違いますか。
- A. The providing component must list every component that will receive its value.　（値を提供するコンポーネントは、その値を受け取るすべてのコンポーネントを列挙しなければならない。）
- **B. The providing component does not know exactly which component receives the value.**　（値を提供するコンポーネントは、どのコンポーネントがその値を受け取るのかを正確には把握していない。）
- C. The providing component learns which descendant took the value when it is injected.　（値を提供するコンポーネントは、inject されたときにどの子孫がその値を取ったかを知る。）
- D. The providing component sends the value only to its direct child components.　（値を提供するコンポーネントは、直接の子コンポーネントにのみ値を送る。）
- 正解 B（検証モデル B）
- 根拠（段落 2）：Unlike with props, the providing component doesn't know precisely which component is receiving the value.
- 解説：段落 2 によると、props と違い、提供側のコンポーネントはどのコンポーネントが値を受け取っているかを正確には知りません。受け取り側を列挙する、直接の子のみに送る、という内容は述べられておらず、また inject 時に提供側が受け取り手を知るという内容は本文と矛盾します。

**Q2**（main_idea）Which statement best describes a reactive effect, as explained in paragraph 5?
　段落 5 の説明で、リアクティブエフェクトを最もよく表している文はどれですか。
- A. It runs once after a property is read outside the reactive system.　（リアクティブな仕組みの外でプロパティが読み取られた後に一度だけ実行される。）
- B. It needs to be done at the application level to be tracked.　（追跡されるためには、アプリケーションレベルで行う必要がある。）
- **C. It is a process that re-runs a function when the values it depends on change.**　（依存している値が変化したときに関数を再実行する処理である。）
- D. It must be created with `watchEffect()` and nothing else can be used.　（`watchEffect()` で作成しなければならず、他のものは使えない。）
- 正解 C（検証モデル C）
- 根拠（段落 5）：It refers to the process of tracking the dependencies of a function and re-running that function when the values of those dependencies change.
- 解説：段落 5 では、リアクティブエフェクトは関数の依存関係を追跡し、依存する値が変わったときにその関数を再実行する処理だと説明されています。`watchEffect()` は最も直接的な方法ですが、`computed()` や `watch()` など他の部分も内部でエフェクトを使います。また、リアクティブエフェクトの外で読み取られた値はリアクティビティを失うため、外で読んだ後に実行されるという内容は誤りです。

**Q3**（detail）What happens if a property's value is read outside a reactive effect?
　プロパティの値がリアクティブエフェクトの外で読み取られると、どうなりますか。
- **A. Vue will not know what to do when the property changes afterwards.**　（そのプロパティが後で変化しても、Vue はどうすればよいか分からない。）
- B. Vue will know how to update the value and will keep tracking it.　（Vue はその値をどう更新すればよいか分かり、追跡を続ける。）
- C. Vue will lose the property itself and remove it from the component.　（Vue はそのプロパティ自体を失い、コンポーネントから削除する。）
- D. Vue will run the effect function again when the property changes later.　（そのプロパティが後で変化したとき、Vue はエフェクト関数を再び実行する。）
- 正解 A（検証モデル A）
- 根拠（段落 7）：If a property's value is read outside a reactive effect it'll 'lose' reactivity, in the sense that Vue won't know what to do if that property subsequently changes.
- 解説：段落 7 では、プロパティの値がリアクティブエフェクトの外で読み取られるとリアクティビティを「失い」、その後プロパティが変化しても Vue は何をすべきか分からなくなる、とあります。失うのはプロパティ自体ではなくリアクティビティです。また、エフェクトが再実行される、追跡が続くという内容は本文と逆です。

### 本文と和訳

### provide / inject
　訳：provide / inject

(1) `provide` and `inject` are a form of inter-component communication.
　訳：`provide` と `inject` は、コンポーネント間通信の一形態です。

(2) When a component provides a value, all descendants of that component can then choose to grab that value, using `inject`. Unlike with props, the providing component doesn't know precisely which component is receiving the value.
　訳：あるコンポーネントが値を provide すると、そのコンポーネントのすべての子孫コンポーネントは `inject` を使ってその値を取得できるようになります。props とは異なり、値を提供するコンポーネントは、どのコンポーネントがその値を受け取っているのかを正確には把握していません。

(3) `provide` and `inject` are sometimes used to avoid prop drilling. They can also be used as an implicit way for a component to communicate with its slot contents.
　訳：`provide` と `inject` は、prop drilling を避けるために使われることがあります。また、コンポーネントがスロットの内容と暗黙的にやり取りする方法としても使えます。

(4) `provide` can also be used at the application level, making a value available to all components within that application.
　訳：`provide` はアプリケーションレベルでも使用でき、そのアプリケーション内のすべてのコンポーネントで値を利用可能にできます。

### reactive effect
　訳：リアクティブエフェクト

(5) A reactive effect is part of Vue's reactivity system. It refers to the process of tracking the dependencies of a function and re-running that function when the values of those dependencies change.
　訳：リアクティブエフェクトは Vue のリアクティビティシステムの一部です。これは、関数の依存関係を追跡し、それらの依存する値が変化したときにその関数を再実行する処理を指します。

(6) `watchEffect()` is the most direct way to create an effect. Various other parts of Vue use effects internally. e.g. component rendering updates, `computed()` and `watch()`.
　訳：`watchEffect()` はエフェクトを作成する最も直接的な方法です。Vue の他のさまざまな部分も内部でエフェクトを使っています。例えば、コンポーネントのレンダリング更新、`computed()`、`watch()` などです。

(7) Vue can only track reactive dependencies within a reactive effect. If a property's value is read outside a reactive effect it'll 'lose' reactivity, in the sense that Vue won't know what to do if that property subsequently changes.
　訳：Vue がリアクティブな依存関係を追跡できるのは、リアクティブエフェクトの中だけです。プロパティの値がリアクティブエフェクトの外で読み取られると、リアクティビティを「失い」ます。つまり、そのプロパティがその後変化しても、Vue は何をすべきか分からなくなります。

(8) The term is derived from 'side effect'. Calling the effect function is a side effect of the property value being changed.
　訳：この用語は「副作用(side effect)」に由来します。エフェクト関数を呼び出すことは、プロパティの値が変更されたことによる副作用です。

### 用語集

- 段落 2：descendants（descendant）＝子孫(コンポーネントツリーでの下位のコンポーネント)
- 段落 2：grab（grab）＝取得する、つかむ
- 段落 2：precisely（precisely）＝正確に
- 段落 3：prop drilling（prop drilling）＝props を何階層も経由して渡すこと(プロップドリリング)
- 段落 3：implicit（implicit）＝暗黙的な
- 段落 3：slot contents（slot contents）＝スロットの内容(スロットに渡される内容)
- 段落 5：reactivity system（reactivity system）＝リアクティビティシステム(値の変化を追跡して自動で反映する仕組み)
- 段落 5：refers to（refer to）＝~を指す
- 段落 5：tracking（track）＝追跡する
- 段落 5：dependencies（dependency）＝依存関係(関数が依存しているリアクティブな値)
- 段落 6：internally（internally）＝内部的に
- 段落 7：subsequently（subsequently）＝その後に
- 段落 8：derived from（be derived from）＝~に由来する
- 段落 8：side effect（side effect）＝副作用

## 問題 2284：Vite crashes with ENOSPC error（234 語）

- Vite 公式ドキュメント（MIT）・Easy・https://github.com/vitejs/vite/blob/main/docs/guide/troubleshooting.md

**Q1**（detail）According to the passage, what causes the ENOSPC error on Linux?
　この文章によると、LinuxでENOSPCエラーが起こる原因は何ですか。
- **A. The project contains more files than Linux allows to be monitored for changes at once.**　（プロジェクトに含まれるファイル数が、Linuxが一度に変更を監視できる数を超えている。）
- B. A previous change to /etc/sysctl.conf permanently lowered the file watcher limit.　（/etc/sysctl.conf への以前の変更によって、ファイルウォッチャーの上限が恒久的に下げられた。）
- C. The disk is full because images and assets take more space than the partition has.　（画像やアセットがパーティションの容量より多くの領域を使うため、ディスクがいっぱいになっている。）
- D. Vite opens more network connections than the default system limit permits.　（Viteが開くネットワーク接続の数が、システムの既定の上限を超えている。）
- 正解 A（検証モデル A）
- 根拠（段落 3）：exceed the system's file watcher limit
- 解説：段落 3 によると、エラーはプロジェクトディレクトリのファイルが多すぎてシステムのファイルウォッチャー上限を超えたときに起こります。「ディスクがいっぱい」という選択肢はENOSPCという名前から連想しやすいですが、原因はディスク容量ではなく監視数の上限です。ネットワーク接続数や sysctl.conf の過去の変更については、文章では原因として述べられていません。

**Q2**（detail）Why can network requests stop loading when a self-signed certificate is used?
　自己署名証明書を使うと、なぜネットワークリクエストの読み込みが止まることがありますか。
- A. Chrome blocks all requests to servers whose certificate was issued without a trusted authority.　（Chromeは、信頼された認証局なしで発行された証明書を持つサーバーへのすべてのリクエストをブロックする。）
- B. Vite ignores the caching rules that Chrome sends when the SSL certificate is self-signed.　（SSL証明書が自己署名の場合、ViteはChromeが送るキャッシュのルールを無視する。）
- **C. Chrome disregards the caching rules for such a certificate, but Vite needs those rules to work properly.**　（Chromeはそのような証明書ではキャッシュのルールを無視するが、Viteは正しく動作するためにそのルールを必要とする。）
- D. Chrome caches every response too aggressively, so Vite receives outdated content from the server.　（Chromeがすべてのレスポンスを過度に積極的にキャッシュするため、Viteはサーバーから古いコンテンツを受け取る。）
- 正解 C（検証モデル C）
- 根拠（段落 8）：When using a self-signed SSL certificate, Chrome ignores all caching directives and reloads the content.
- 解説：段落 8 では、自己署名SSL証明書を使うとChromeがキャッシュのディレクティブを無視してコンテンツを再読み込みし、Viteはそのディレクティブにrelyしているためリクエストが読み込まれなくなると説明されています。無視するのはViteではなくChromeなので、Viteが無視するという選択肢は主体が逆です。過剰にキャッシュするという説明や、リクエストを全面ブロックするという説明は本文にありません。

**Q3**（vocabulary）The word "mitigate" in paragraph 14 is closest in meaning to ...
　段落 14 の「mitigate」に最も近い意味はどれですか。
- **A. lessen the impact of**
- B. automatically log
- C. publicly report
- D. deliberately reproduce
- 正解 A（検証モデル A）
- 根拠（段落 14）：This is because Node.js limits request header size to mitigate CVE-2018-12121.
- 解説：Node.jsはリクエストヘッダーのサイズを制限することで、CVE-2018-12121という脆弱性の影響を軽減しています。したがって「mitigate」は「lessen the impact of(〜の影響を軽くする)」に最も近い意味です。「automatically log」（自動で記録する）・「publicly report」（公表する）・「deliberately reproduce」（わざと再現する）は、ヘッダーのサイズを制限して脆弱性を防ぐという文脈に合いません。

### 本文と和訳

### Vite crashes with ENOSPC error
　訳：ViteがENOSPCエラーでクラッシュする

(1) If you see an error like this on Linux:
　訳：Linuxで次のようなエラーが表示された場合:

(2) > Error: ENOSPC: System limit for number of file watchers reached
　訳：Error: ENOSPC: System limit for number of file watchers reached

(3) This happens when you have too many files in your project directory (e.g., many images or assets) and exceed the system's file watcher limit. Linux has a default limit of around 8,192-10,000 file watchers.
　訳：これは、プロジェクトのディレクトリ内にファイルが多すぎて(例: 大量の画像やアセット)、システムのファイルウォッチャーの上限を超えたときに起こります。Linuxの既定の上限は約8,192〜10,000個のファイルウォッチャーです。

(4) To solve this, you can:
　訳：これを解決するには、次の方法があります:

(5) - Increase the system file watcher limit:
　訳：システムのファイルウォッチャーの上限を引き上げる:

```
# Check current limit
$ cat /proc/sys/fs/inotify/max_user_watches
# Increase limit (temporary)
$ sudo sysctl fs.inotify.max_user_watches=524288
# Make it permanent - add to /etc/sysctl.conf (or edit if it already exists)
$ echo "fs.inotify.max_user_watches=524288" | sudo tee -a /etc/sysctl.conf
$ sudo sysctl -p
```

(6) - Exclude directories with many files from file watching using `server.watch.ignored`
　訳：`server.watch.ignored` を使って、ファイルが多いディレクトリをファイル監視の対象から除外する

(7) - Use polling instead of file system events with `server.watch.usePolling`. Note that polling uses more CPU resources
　訳：`server.watch.usePolling` を使って、ファイルシステムイベントの代わりにポーリングを使う。ポーリングはCPUリソースをより多く消費する点に注意してください

### Network requests stop loading
　訳：ネットワークリクエストの読み込みが止まる

(8) When using a self-signed SSL certificate, Chrome ignores all caching directives and reloads the content. Vite relies on these caching directives.
　訳：自己署名SSL証明書を使っていると、Chromeはすべてのキャッシュディレクティブを無視してコンテンツを再読み込みします。Viteはこれらのキャッシュディレクティブに依存しています。

(9) To resolve the problem use a trusted SSL cert.
　訳：この問題を解決するには、信頼されたSSL証明書を使ってください。

### macOS
　訳：macOS

(10) You can install a trusted cert via the CLI with this command:
　訳：次のコマンドを使えば、CLIから信頼された証明書をインストールできます:

```
security add-trusted-cert -d -r trustRoot -k ~/Library/Keychains/login.keychain-db your-cert.cer
```

(11) Or, by importing it into the Keychain Access app and updating the trust of your cert to "Always Trust."
　訳：または、証明書をキーチェーンアクセスアプリにインポートし、その証明書の信頼設定を「常に信頼」に更新します。

### 431 Request Header Fields Too Large
　訳：431 Request Header Fields Too Large

(12) When the server / WebSocket server receives a large HTTP header, the request will be dropped and the following warning will be shown.
　訳：サーバー/WebSocketサーバーが大きなHTTPヘッダーを受信すると、そのリクエストは破棄され、次の警告が表示されます。

(13) > Server responded with status code 431. See https://vite.dev/guide/troubleshooting.html#_431-request-header-fields-too-large.
　訳：Server responded with status code 431. See https://vite.dev/guide/troubleshooting.html#_431-request-header-fields-too-large.

(14) This is because Node.js limits request header size to mitigate CVE-2018-12121.
　訳：これは、Node.jsがCVE-2018-12121を軽減するためにリクエストヘッダーのサイズを制限しているためです。

(15) To avoid this, try to reduce your request header size. For example, if the cookie is long, delete it. Or you can use `--max-http-header-size` to change max header size.
　訳：これを避けるには、リクエストヘッダーのサイズを小さくしてみてください。たとえば、Cookieが長い場合は削除します。あるいは、`--max-http-header-size` を使って最大ヘッダーサイズを変更することもできます。

### 用語集

- 段落 -：crashes（crash）＝(プログラムが)異常終了する、クラッシュする
- 段落 2：file watchers（file watcher）＝ファイルの変更を監視する仕組み(ウォッチャー)
- 段落 3：exceed（exceed）＝(上限など)を超える
- 段落 6：Exclude（exclude）＝〜を除外する
- 段落 7：polling（polling）＝ポーリング(一定間隔で繰り返し状態を確認する方式)
- 段落 8：self-signed（self-signed）＝自己署名の(認証局ではなく自分で署名した)
- 段落 8：directives（directive）＝指示、ディレクティブ
- 段落 8：relies on（rely on）＝〜に依存する、頼る
- 段落 9：resolve（resolve）＝(問題)を解決する
- 段落 12：dropped（drop）＝(リクエストが)破棄される、処理されずに捨てられる
- 段落 14：mitigate（mitigate）＝(リスクや影響)を軽減する

## 問題 2277：Deploying a Static Site（203 語）

- Vite 公式ドキュメント（MIT）・Easy・https://github.com/vitejs/vite/blob/main/docs/guide/static-deploy.md

**Q1**（detail）According to the passage, what is `vite preview` meant to be used for?
　本文によると、`vite preview` は何のために使うものですか。
- **A. Checking the built site on your own computer before you deploy it**　（デプロイする前に、ビルドしたサイトを自分のコンピューターで確認すること）
- B. Pre-rendering pages to HTML on the server so the client can hydrate them　（サーバー側でページを HTML に事前レンダリングし、クライアントでハイドレートできるようにすること）
- C. Running a development server that reloads as you edit the source files　（ソースファイルを編集するたびに再読み込みされる開発サーバーを動かすこと）
- D. Serving the built site to real users from a Node.js production server　（ビルドしたサイトを Node.js の本番サーバーから実際のユーザーに配信すること）
- 正解 A（検証モデル A）
- 根拠（段落 5）：It is important to note that `vite preview` is intended for previewing the build locally and not meant as a production server.
- 解説：段落 5 によると、`vite preview` はビルド結果をローカルで確認するためのもので、本番サーバーとして使うものではありません。したがって「自分のコンピューターで確認する」が正解です。本番ユーザーへの配信は本文で明確に否定されています。開発サーバーの説明は `vite preview` ではなく別の話で、SSR の事前レンダリングは段落 6 の別機能の説明です。

**Q2**（vocabulary）The word "extrapolate" in paragraph 2 is closest in meaning to ...
　段落 2 の「extrapolate」に最も近い意味はどれですか。
- **A. adapt them by reasoning from the examples given**
- B. copy them word for word without any changes
- C. check them against the official SSR Guide
- D. remove them from the build process entirely
- 正解 A（検証モデル A）
- 根拠（段落 2）：This location can be changed using `build.outDir`, and you can extrapolate instructions from these guides in that case.
- 解説：出力先を `build.outDir` で変更した場合、ガイドの手順をそのまま使うことはできず、例から考えて自分の設定に当てはめることになります。そのため「例から推論して適応させる」が最も近い意味です。「そのままコピーする」は変更が必要という文脈に合いません。

**Q3**（purpose）Why does the author mention the SSR Guide and the Backend Integration guide in paragraph 6?
　段落 6 で著者が SSR Guide と Backend Integration guide に言及しているのはなぜですか。
- A. To recommend replacing these static guides with SSR for better production performance　（本番環境でのパフォーマンス向上のために、これらの静的ガイドを SSR に置き換えることを勧めるため）
- **B. To direct readers to other resources if their needs go beyond static deployment**　（静的デプロイを超える要件がある読者を、ほかの資料へ案内するため）
- C. To explain that static deployment has to be finished before SSR can be set up　（SSR を設定する前に、静的デプロイを完了させておく必要があると説明するため）
- D. To show that a Vite project must pick either SSR or a traditional backend at build time　（Vite プロジェクトではビルド時に SSR か従来のバックエンドのどちらかを選ばなければならないと示すため）
- 正解 B（検証モデル B）
- 根拠（段落 6）：Check out the SSR Guide to learn about this feature.
- 解説：段落 6 では、これらのガイドが静的デプロイを扱うことを述べたうえで、SSR や従来のサーバーサイドフレームワークとの連携に関心がある読者に別のガイドを案内しています。そのため「他の資料への案内」が正解です。SSR の前に静的デプロイが必要だという順序や、ビルド時にどちらかを選ぶという条件、静的ガイドを SSR に置き換える勧めは、本文に書かれていません。

### 本文と和訳

### Deploying a Static Site
　訳：静的サイトのデプロイ

(1) The following guides are based on some shared assumptions:
　訳：以下のガイドは、いくつかの共通の前提に基づいています。

(2) - You are using the default build output location (`dist`). This location can be changed using `build.outDir`, and you can extrapolate instructions from these guides in that case.
　訳：デフォルトのビルド出力先(`dist`)を使用していること。この場所は `build.outDir` で変更できます。その場合は、これらのガイドの手順を応用して読み替えてください。

(3) - You are using npm. You can use equivalent commands to run the scripts if you are using Yarn or other package managers.
　訳：npm を使用していること。Yarn やその他のパッケージマネージャーを使っている場合は、同等のコマンドでスクリプトを実行できます。

(4) - Vite is installed as a local dev dependency in your project, and you have setup the following npm scripts:
　訳：Vite がプロジェクトにローカルの開発用依存パッケージとしてインストールされており、次の npm スクリプトが設定されていること。

```
{
  "scripts": {
    "build": "vite build",
    "preview": "vite preview"
  }
}
```

(5) It is important to note that `vite preview` is intended for previewing the build locally and not meant as a production server.
　訳：`vite preview` はビルド結果をローカルで確認するためのものであり、本番サーバーとして使うことを想定していない点に注意してください。

(6) These guides provide instructions for performing a static deployment of your Vite site. Vite also supports Server-Side Rendering. SSR refers to front-end frameworks that support running the same application in Node.js, pre-rendering it to HTML, and finally hydrating it on the client. Check out the SSR Guide to learn about this feature. On the other hand, if you are looking for integration with traditional server-side frameworks, check out the Backend Integration guide instead.
　訳：これらのガイドでは、Vite サイトを静的にデプロイする手順を説明します。Vite はサーバーサイドレンダリング(SSR)もサポートしています。SSR とは、同じアプリケーションを Node.js 上で実行し、HTML に事前レンダリングして、最後にクライアント側でハイドレートすることをサポートするフロントエンドフレームワークを指します。この機能については SSR ガイドを参照してください。一方、従来のサーバーサイドフレームワークとの統合をお探しの場合は、代わりに Backend Integration ガイドを参照してください。

### Building the App
　訳：アプリのビルド

(7) You may run `npm run build` command to build the app.
　訳：アプリをビルドするには、`npm run build` コマンドを実行します。

```
$ npm run build
```

(8) By default, the build output will be placed at `dist`. You may deploy this `dist` folder to any of your preferred platforms.
　訳：デフォルトでは、ビルド出力は `dist` に配置されます。この `dist` フォルダーは、お好みのどのプラットフォームにもデプロイできます。

### 用語集

- 段落 1：based on（be based on）＝〜に基づいている
- 段落 1：assumptions（assumption）＝前提、想定
- 段落 2：extrapolate（extrapolate）＝既知の情報から推測して応用する
- 段落 3：equivalent（equivalent）＝同等の、相当する
- 段落 4：dev dependency（dev dependency）＝開発時のみ必要な依存パッケージ
- 段落 6：refers to（refer to）＝〜を指す
- 段落 6：pre-rendering（pre-render）＝事前にレンダリングする
- 段落 6：hydrating（hydrate）＝ハイドレートする(事前生成した HTML をクライアントで動作可能にする)
- 段落 6：Check out（check out）＝〜を見てみる、確認する
- 段落 6：On the other hand（on the other hand）＝一方で、他方
- 段落 6：looking for（look for）＝〜を探している、求めている
- 段落 6：integration（integration）＝統合、連携
- 段落 6：traditional（traditional）＝従来の、昔ながらの
- 段落 8：By default（by default）＝デフォルトでは、初期設定では
- 段落 8：preferred（preferred）＝好みの、希望する

## 問題 2252：Env Variables and Modes（263 語）

- Vite 公式ドキュメント（MIT）・Easy・https://github.com/vitejs/vite/blob/main/docs/guide/env-and-mode.md

**Q1**（detail）According to the passage, which env variables are exposed to client code?
　本文によると、どの env 変数がクライアントのコードに公開されますか。
- A. Variables are made visible in browser-side code once Vite converts them to number or boolean types.　（Vite が変数を数値型や真偽値型に変換すると、その変数はブラウザ側のコードから見えるようになる。）
- B. Variables become visible in browser-side code when the app is built with `NODE_ENV='production'`.　（アプリを `NODE_ENV='production'` でビルドすると、変数はブラウザ側のコードから見えるようになる。）
- **C. Variables whose names begin with the `VITE_` prefix become visible in browser-side code.**　（名前が `VITE_` という接頭辞で始まる変数は、ブラウザ側のコードから見えるようになる。）
- D. Variables written in a `.env` file become visible in browser-side code after bundling.　（`.env` ファイルに書かれた変数は、バンドル後にブラウザ側のコードから見えるようになる。）
- 正解 C（検証モデル C）
- 根拠（段落 10）：Variables prefixed with `VITE_` will be exposed in client-side source code after Vite bundling.
- 解説：段落 10 では、`VITE_` で始まる変数がバンドル後にクライアント側のコードへ公開されると述べられています。`.env` に書かれているだけでは公開されません。実際、例の `DB_PASSWORD` は公開されません。型の変換はユーザーが自分で行うもので、公開の条件ではありません。`NODE_ENV='production'` は `import.meta.env.PROD` に関する説明で、公開の条件ではありません。

**Q2**（vocabulary）The word "leaking" in paragraph 10 is closest in meaning to ...
　段落 10 の「leaking」に最も近い意味はどれですか。
- A. carefully encrypting
- **B. unintentionally revealing**
- C. slowly deleting
- D. automatically converting
- 正解 B（検証モデル B）
- 根拠（段落 10）：To prevent accidentally leaking env variables to the client, avoid using this prefix.
- 解説：「accidentally leaking env variables to the client」は、env 変数を誤ってクライアントに漏らしてしまうことを指します。そのため「unintentionally revealing(意図せず明かしてしまう)」が最も近い意味です。「carefully encrypting」（注意して暗号化する）・「slowly deleting」（ゆっくり消す）・「automatically converting」（自動で変換する）は、誤ってクライアントに出てしまうという accidentally の文脈に合いません。

**Q3**（inference）What can be inferred about a secret stored in a `VITE_` variable?
　`VITE_` 変数に保存された秘密情報について、何が推測できますか。
- **A. Anyone who inspects the built client code may be able to read its value.**　（ビルドされたクライアントのコードを調べれば、誰でもその値を読める可能性がある。）
- B. Its value is encrypted during the build and decrypted by the server at runtime.　（その値はビルド時に暗号化され、実行時にサーバーで復号される。）
- C. Its value stays hidden from users as long as the app runs in production mode.　（アプリが本番モードで動いている間は、その値はユーザーから隠されたままである。）
- D. Its value is removed from production builds by tree-shaking, like code inside a `DEV` check.　（その値は、`DEV` チェックの中のコードと同じように、ツリーシェイキングによって本番ビルドから取り除かれる。）
- 正解 A（検証モデル A）
- 根拠（段落 14）：The values of these variables are bundled into your source code at build time.
- 解説：段落 14 によると、`VITE_*` 変数の値はビルド時にソースコードへバンドルされます。つまり、クライアントのコードに値がそのまま含まれるため、ビルド後のコードを調べれば読める可能性があると推測できます。暗号化や復号についての記述はありません。本番モードでも値はバンドルされたままです。ツリーシェイキングの例は `import.meta.env.DEV` のコードに関するもので、`VITE_` 変数の値を取り除く仕組みではありません。

### 本文と和訳

### Env Variables and Modes
　訳：環境変数とモード

(1) Vite exposes certain constants under the special `import.meta.env` object.
　訳：Vite は、特別な `import.meta.env` オブジェクトを通じていくつかの定数を公開します。

```
if (import.meta.env.DEV) {
  // code inside here will be tree-shaken in production builds
  console.log('Dev mode')
}
```

(2) These constants are defined as global variables during dev and statically replaced at build time to make tree-shaking effective.
　訳：これらの定数は、開発中はグローバル変数として定義され、ビルド時には静的に置き換えられるため、ツリーシェイキングが効果的に働きます。

### Built-in Constants
　訳：組み込み定数

(3) Some built-in constants are available in all cases:
　訳：いくつかの組み込み定数は、どのような場合でも利用できます。

(4) - `import.meta.env.MODE`: {string} the mode the app is running in.
　訳：`import.meta.env.MODE`: {string} アプリが実行されているモード。

(5) - `import.meta.env.BASE_URL`: {string} the base url the app is being served from. This is determined by the `base` config option.
　訳：`import.meta.env.BASE_URL`: {string} アプリが配信されているベース URL。これは `base` 設定オプションによって決まります。

(6) - `import.meta.env.PROD`: {boolean} whether the app is running in production (running the dev server with `NODE_ENV='production'` or running an app built with `NODE_ENV='production'`).
　訳：`import.meta.env.PROD`: {boolean} アプリが本番環境で実行されているかどうか(`NODE_ENV='production'` で開発サーバーを実行している場合、または `NODE_ENV='production'` でビルドしたアプリを実行している場合)。

(7) - `import.meta.env.DEV`: {boolean} whether the app is running in development (always the opposite of `import.meta.env.PROD`)
　訳：`import.meta.env.DEV`: {boolean} アプリが開発環境で実行されているかどうか(常に `import.meta.env.PROD` の逆になります)

(8) - `import.meta.env.SSR`: {boolean} whether the app is running in the server.
　訳：`import.meta.env.SSR`: {boolean} アプリがサーバー上で実行されているかどうか。

### Env Variables
　訳：環境変数

(9) Vite exposes env variables under the `import.meta.env` object as strings automatically.
　訳：Vite は、env 変数を文字列として `import.meta.env` オブジェクトから自動的に公開します。

(10) Variables prefixed with `VITE_` will be exposed in client-side source code after Vite bundling. To prevent accidentally leaking env variables to the client, avoid using this prefix. As an example, consider the following:
　訳：`VITE_` という接頭辞が付いた変数は、Vite によるバンドルの後、クライアント側のソースコードに公開されます。env 変数を誤ってクライアントに漏らしてしまうことを防ぐには、この接頭辞を使わないようにしてください。例として、次のものを考えてみましょう。

```
VITE_SOME_KEY=123
DB_PASSWORD=foobar
```

(11) The parsed value of `VITE_SOME_KEY` – `"123"` – will be exposed on the client, but the value of `DB_PASSWORD` will not. You can test this by adding the following to your code:
　訳：`VITE_SOME_KEY` のパースされた値 `"123"` はクライアントに公開されますが、`DB_PASSWORD` の値は公開されません。次のコードを自分のコードに追加して、これを試すことができます。

```
console.log(import.meta.env.VITE_SOME_KEY) // "123"
console.log(import.meta.env.DB_PASSWORD) // undefined
```

(12) If you want to customize the env variables prefix, see the envPrefix option.
　訳：env 変数の接頭辞をカスタマイズしたい場合は、envPrefix オプションを参照してください。

(13) As shown above, `VITE_SOME_KEY` is a number but returns a string when parsed. The same would also happen for boolean env variables. Make sure to convert to the desired type when using it in your code.
　訳：上で示したように、`VITE_SOME_KEY` は数値ですが、パースされると文字列として返されます。真偽値の env 変数でも同じことが起こります。コードで使うときは、必ず目的の型に変換してください。

(14) `VITE_*` variables should not contain sensitive information such as API keys. The values of these variables are bundled into your source code at build time. For production deployments, consider a backend server or serverless/edge functions to properly secure secrets.
　訳：`VITE_*` 変数には、API キーなどの機密情報を含めてはいけません。これらの変数の値は、ビルド時にソースコードへバンドルされます。本番環境へのデプロイでは、バックエンドサーバーやサーバーレス/エッジ関数を使って、シークレットを適切に保護することを検討してください。

### 用語集

- 段落 1：exposes（expose）＝(外部から使える・見える状態に)公開する
- 段落 2：statically（statically）＝静的に(実行時ではなくビルド時などにあらかじめ決めて)
- 段落 2：tree-shaking（tree-shaking）＝ツリーシェイキング(使われていないコードをビルド時に取り除く最適化)
- 段落 3：built-in（built-in）＝組み込みの、標準で備わっている
- 段落 7：opposite（opposite）＝逆、反対のもの
- 段落 10：prefixed（prefix）＝接頭辞が付けられた
- 段落 10：bundling（bundling）＝バンドル(複数のファイルを1つにまとめる処理)
- 段落 10：leaking（leak）＝(意図せず)漏らすこと、漏洩させること
- 段落 11：parsed（parse）＝構文解析された、読み取って解釈された
- 段落 12：customize（customize）＝カスタマイズする、好みに合わせて変更する
- 段落 13：convert（convert）＝変換する
- 段落 14：sensitive（sensitive）＝機密の、取り扱いに注意が必要な
- 段落 14：secrets（secret）＝シークレット(パスワードやAPIキーなどの秘密情報)

## 問題 2234：plugins（258 語）

- Vite 公式ドキュメント（MIT）・Easy・https://github.com/vitejs/vite/blob/main/docs/config/shared-options.md

**Q1**（detail）According to paragraph 5, what happens to files in the `publicDir` directory during a build?
　段落 5 によると、ビルド中に `publicDir` ディレクトリ内のファイルはどうなりますか。
- A. They are compiled by plugins first and then copied to the build output.　（まずプラグインでコンパイルされ、その後ビルド出力にコピーされる。）
- B. They are merged into the bundle and renamed with hashes during the build.　（ビルド中にバンドルへ統合され、ハッシュ付きの名前に変更される。）
- **C. They are delivered to the build output in their original form.**　（元の形のままビルド出力に届けられる。）
- D. They are served at the root during dev but left out of the build output.　（開発中はルートで配信されるが、ビルド出力には含まれない。）
- 正解 C（検証モデル C）
- 根拠（段落 5）：Files in this directory are served at `/` during dev and copied to the root of `outDir` during build, and are always served or copied as-is without transform.
- 解説：段落 5 によると、`publicDir` 内のファイルは開発中は `/` で配信され、ビルド時には `outDir` のルートにコピーされ、どちらも変換なしでそのまま扱われます。したがって「元の形のままビルド出力に届けられる」が正解です。「プラグインでコンパイルされる」は「without transform」と矛盾します。「ビルド出力には含まれない」はビルド時にコピーされるという記述と反します。「バンドルに統合されハッシュ付きの名前になる」という記述は本文にありません。

**Q2**（vocabulary）The word "flattened" in paragraph 2 is closest in meaning to ...
　段落 2 の「flattened」に最も近い意味はどれですか。
- A. filtered to remove empty values
- **B. combined into a single-level list**
- C. loaded asynchronously in parallel
- D. sorted by their priority
- 正解 B（検証モデル B）
- 根拠（段落 2）：Falsy plugins are ignored and arrays of plugins are flattened.
- 解説：「arrays of plugins are flattened」は、入れ子になったプラグインの配列を一段の配列にまとめるという意味です。「Falsy plugins are ignored」が空の値を無視する部分を別に説明しているため、「filtered to remove empty values」は flattened の意味ではありません。「loaded asynchronously in parallel」は読み込み方、「sorted by their priority」は並べ替えの話で、入れ子の配列を 1 段にするという意味ではありません。

**Q3**（detail）According to paragraph 14, what happens to a relative alias value?
　段落 14 によると、相対パスのエイリアス値はどうなりますか。
- **A. It is inserted unchanged and not converted into a file system location.**　（変更されずに挿入され、ファイルシステム上の場所には変換されない。）
- B. It is rejected with an error before the import statements are processed.　（import 文が処理される前にエラーとして拒否される。）
- C. It is converted to an absolute path based on the project root.　（プロジェクトルートを基準にした絶対パスに変換される。）
- D. It is resolved by plugins into a file system path before being applied.　（適用される前にプラグインによってファイルシステムのパスへ解決される。）
- 正解 A（検証モデル A）
- 根拠（段落 14）：Relative alias values will be used as-is and will not be resolved into file system paths.
- 解説：段落 14 では、相対パスのエイリアス値はそのまま使われ、ファイルシステムのパスには解決されないと述べています。そのため「変更されずに挿入され、ファイルシステム上の場所には変換されない」が正解です。「絶対パスに変換される」と「プラグインがパスへ解決する」は、解決されないという記述と逆です。「エラーで拒否される」という記述は本文にありません。

### 本文と和訳

### plugins
　訳：plugins

(1) - Type: `(Plugin | Plugin[] | Promise<Plugin | Plugin[]>)[]`
　訳：型: `(Plugin | Plugin[] | Promise<Plugin | Plugin[]>)[]`

(2) Array of plugins to use. Falsy plugins are ignored and arrays of plugins are flattened. If a promise is returned, it would be resolved before running. See Plugin API for more details on Vite plugins.
　訳：使用するプラグインの配列です。falsy なプラグインは無視され、プラグインの配列は平坦化されます。Promise が返された場合は、実行前に解決されます。Vite プラグインの詳細については Plugin API を参照してください。

### publicDir
　訳：publicDir

(3) - Type: `string | false`
　訳：型: `string | false`

(4) - Default: `"public"`
　訳：デフォルト: `"public"`

(5) Directory to serve as plain static assets. Files in this directory are served at `/` during dev and copied to the root of `outDir` during build, and are always served or copied as-is without transform. The value can be either an absolute file system path or a path relative to project root.
　訳：プレーンな静的アセットとして配信するディレクトリです。このディレクトリ内のファイルは、開発中は `/` で配信され、ビルド時には `outDir` のルートにコピーされます。いずれの場合も、変換されずに常にそのまま配信またはコピーされます。値には、ファイルシステムの絶対パス、またはプロジェクトルートからの相対パスを指定できます。

(6) Defining `publicDir` as `false` disables this feature.
　訳：`publicDir` を `false` に設定すると、この機能は無効になります。

(7) See The `public` Directory for more details.
　訳：詳細については The `public` Directory を参照してください。

### cacheDir
　訳：cacheDir

(8) - Type: `string`
　訳：型: `string`

(9) - Default: `"node_modules/.vite"`
　訳：デフォルト: `"node_modules/.vite"`

(10) Directory to save cache files. Files in this directory are pre-bundled deps or some other cache files generated by vite, which can improve the performance. You can use `--force` flag or manually delete the directory to regenerate the cache files. The value can be either an absolute file system path or a path relative to project root. Default to `.vite` when no `package.json` is detected.
　訳：キャッシュファイルを保存するディレクトリです。このディレクトリ内のファイルは、事前バンドルされた依存関係や、vite が生成するその他のキャッシュファイルで、パフォーマンスの向上に役立ちます。キャッシュファイルを再生成するには、`--force` フラグを使うか、ディレクトリを手動で削除します。値には、ファイルシステムの絶対パス、またはプロジェクトルートからの相対パスを指定できます。`package.json` が検出されない場合のデフォルトは `.vite` です。

### resolve.alias
　訳：resolve.alias

(11) - Type: `Record<string, string> | Array<{ find: string | RegExp, replacement: string }>`
　訳：型: `Record<string, string> | Array<{ find: string | RegExp, replacement: string }>`

(12) Defines aliases used to replace values in `import` or `require` statements. This works similar to `@rollup/plugin-alias`.
　訳：`import` 文や `require` 文の中の値を置き換えるためのエイリアスを定義します。これは `@rollup/plugin-alias` と似た動作をします。

(13) The order of the entries is important, in that the first defined rules are applied first.
　訳：エントリの順序は重要で、先に定義されたルールが先に適用されます。

(14) When aliasing to file system paths, always use absolute paths. Relative alias values will be used as-is and will not be resolved into file system paths.
　訳：ファイルシステムのパスにエイリアスを設定する場合は、常に絶対パスを使用してください。相対パスのエイリアス値はそのまま使われ、ファイルシステムのパスには解決されません。

(15) More advanced custom resolution can be achieved through plugins.
　訳：より高度なカスタム解決は、プラグインを通じて実現できます。

(16) If you have configured aliases for SSR externalized dependencies, you may want to alias the actual `node_modules` packages. Both Yarn and pnpm support aliasing via the `npm:` prefix.
　訳：SSR の外部化された依存関係にエイリアスを設定している場合は、実際の `node_modules` パッケージにエイリアスを設定するとよいでしょう。Yarn と pnpm はどちらも `npm:` プレフィックスによるエイリアス設定をサポートしています。

### 用語集

- 段落 2：Falsy（falsy）＝偽として評価される(false, null, undefined, 0 など)
- 段落 2：flattened（flatten）＝入れ子の配列を一段の平らな配列にする
- 段落 2：resolved（resolve）＝(Promise が)解決されて値が得られる
- 段落 5：static assets（static asset）＝静的アセット(画像や固定ファイルなど、処理されずに配信されるファイル)
- 段落 5：as-is（as-is）＝そのままの状態で、変更を加えずに
- 段落 5：relative（relative）＝(パスが)相対的な、基準位置からの
- 段落 10：regenerate（regenerate）＝再生成する
- 段落 10：detected（detect）＝検出される、見つかる
- 段落 12：aliases（alias）＝エイリアス(別名。import パスを置き換えるための短縮名)
- 段落 16：externalized（externalize）＝外部化された(バンドルに含めず外部のものとして扱われる)
- 段落 16：prefix（prefix）＝接頭辞、先頭に付ける文字列

## 問題 2237：appType（234 語）

- Vite 公式ドキュメント（MIT）・Normal・https://github.com/vitejs/vite/blob/main/docs/config/shared-options.md

**Q1**（detail）According to the passage, what does Vite do when `appType` is set to `'mpa'`?
　本文によると、`appType` が `'mpa'` のとき Vite は何をしますか。
- A. It applies the SPA fallback but leaves out HTML middlewares.　（SPAフォールバックは適用するが、HTMLミドルウェアは含めない。）
- B. It adds HTML middlewares and configures sirv with `single: true` in preview.　（HTMLミドルウェアを追加し、プレビューで sirv を `single: true` で設定する。）
- **C. It adds HTML middlewares but does not apply the SPA fallback.**　（HTMLミドルウェアを追加するが、SPAフォールバックは適用しない。）
- D. It skips HTML middlewares so the framework can handle HTML itself.　（HTMLミドルウェアを省き、フレームワークが自分でHTMLを扱えるようにする。）
- 正解 C（検証モデル C）
- 根拠（段落 5）：`'mpa'`: include HTML middlewares
- 解説：`'mpa'` は HTML ミドルウェアを含めるだけで、SPA フォールバックや sirv の `single: true` は `'spa'` の説明にのみ出てきます。「HTMLミドルウェアを省く」は `'custom'` の動作、「SPAフォールバックは使うがミドルウェアは含めない」は `'spa'` の説明と矛盾します。

**Q2**（detail）Why does the passage discourage setting the `tsconfig` option?
　本文は、なぜ `tsconfig` オプションを設定しないよう勧めていますか。
- A. It stops Vite from reading any `tsconfig.json` placed in the project root, which breaks type checking.　（Vite がプロジェクトルートにある `tsconfig.json` を読み込まなくなり、型チェックが壊れる。）
- B. It makes Vite ignore TypeScript `references`, which are needed for multi-project setups.　（Vite が TypeScript の `references` を無視するようになり、マルチプロジェクト構成に必要な機能が使えなくなる。）
- **C. It replaces Vite's automatic search for the nearest tsconfig per file, which follows the TypeScript language server.**　（Vite がファイルごとに最も近い tsconfig を自動で探す仕組みを置き換えてしまい、その仕組みは TypeScript language server に合わせたものである。）
- D. It disables `resolve.alias` for imports that rely on `compilerOptions.paths`, which causes errors.　（`compilerOptions.paths` に依存する import で `resolve.alias` が無効になり、エラーが起きる。）
- 正解 C（検証モデル C）
- 根拠（段落 18）：Setting this option is discouraged because it overrides Vite's per-file tsconfig discovery which is aligned with TypeScript language server.
- 解説：段落 18 によると、この設定を推奨しない理由は、TypeScript language server に沿った Vite のファイル単位の tsconfig 検出を上書きしてしまうからです。ルートの `tsconfig.json` を読まなくなるとは書かれておらず、`references` はむしろ使うよう勧められています。また `resolve.alias` が無効になるという記述もありません。

**Q3**（vocabulary）The word "discouraged" in paragraph 18 is closest in meaning to ...
　段落 18 の「discouraged」に最も近い意味はどれですか。
- A. enabled automatically
- B. made optional
- C. prohibited by an error
- **D. advised against**
- 正解 D（検証モデル D）
- 根拠（段落 18）：Setting this option is discouraged because it overrides Vite's per-file tsconfig discovery which is aligned with TypeScript language server.
- 解説：「discouraged」は「推奨されない、やめた方がよい」という意味で、「advised against」が最も近いです。エラーで禁止されるわけではなく、使うこと自体は可能です。また、本文は「任意になる」や「自動で有効になる」とも言っていません。

### 本文と和訳

### appType
　訳：appType

(1) - Type: `'spa' | 'mpa' | 'custom'`
　訳：型: `'spa' | 'mpa' | 'custom'`

(2) - Default: `'spa'`
　訳：デフォルト: `'spa'`

(3) Whether your application is a Single Page Application (SPA), a Multi Page Application (MPA), or Custom Application (SSR and frameworks with custom HTML handling):
　訳：アプリケーションが、シングルページアプリケーション(SPA)、マルチページアプリケーション(MPA)、カスタムアプリケーション(SSR や、独自の HTML 処理を行うフレームワーク)のどれであるかを指定します。

(4) - `'spa'`: include HTML middlewares and use SPA fallback. Configure sirv with `single: true` in preview
　訳：`'spa'`: HTML ミドルウェアを含め、SPA フォールバックを使用します。プレビューでは sirv を `single: true` で設定します。

(5) - `'mpa'`: include HTML middlewares
　訳：`'mpa'`: HTML ミドルウェアを含めます。

(6) - `'custom'`: don't include HTML middlewares
　訳：`'custom'`: HTML ミドルウェアを含めません。

(7) Learn more in Vite's SSR guide. Related: `server.middlewareMode`.
　訳：詳しくは Vite の SSR ガイドを参照してください。関連項目: `server.middlewareMode`。

### devtools
　訳：devtools

(8) - Status: Experimental
　訳：状態: 実験的機能

(9) - Type: `boolean` | `DevToolsConfig`
　訳：型: `boolean` | `DevToolsConfig`

(10) - Default: `false`
　訳：デフォルト: `false`

(11) Enable devtools integration for inspecting the dev server and analyzing builds. Ensure that `@vitejs/devtools` is installed as a dependency. Install `@vitejs/devtools-vite` to inspect the Vite dev server and `@vitejs/devtools-rolldown` to enable build analysis. DevTools runs for both `serve` and `build` by default; use `apply` to limit it to either command.
　訳：開発サーバーの調査やビルドの分析を行うための devtools 連携を有効にします。`@vitejs/devtools` が依存パッケージとしてインストールされていることを確認してください。Vite の開発サーバーを調査するには `@vitejs/devtools-vite` を、ビルド分析を有効にするには `@vitejs/devtools-rolldown` をインストールします。DevTools はデフォルトでは `serve` と `build` の両方で動作します。どちらか一方のコマンドに限定するには `apply` を使用します。

(12) Plugin `config` hooks cannot change the `devtools` option. Set it in the user config instead.
　訳：プラグインの `config` フックでは `devtools` オプションを変更できません。代わりにユーザー設定で指定してください。

(13) When installed, `@vitejs/devtools` provides the type definitions for this option:
　訳：`@vitejs/devtools` がインストールされていると、このオプションの型定義が提供されます。

```
import { defineConfig } from 'vite'

export default defineConfig({
  devtools: {
    apply: 'serve',
  },
})
```

(14) See Vite DevTools for more details.
　訳：詳しくは Vite DevTools を参照してください。

### tsconfig
　訳：tsconfig

(15) - Type: `string`
　訳：型: `string`

(16) Path to the TypeScript configuration file used by Vite. Relative paths are resolved from the project `root`.
　訳：Vite が使用する TypeScript 設定ファイルへのパスです。相対パスはプロジェクトの `root` を基準に解決されます。

(17) When this option is not set, Vite discovers the closest matching `tsconfig.json` for each file. See TypeScript Compiler Options for more details.
　訳：このオプションを設定しない場合、Vite はファイルごとに、最も近くて条件に合う `tsconfig.json` を検出します。詳しくは TypeScript Compiler Options を参照してください。

(18) Setting this option is discouraged because it overrides Vite's per-file tsconfig discovery which is aligned with TypeScript language server. Prefer placing a `tsconfig.json` near the files it configures and using TypeScript `references` for multi-project setups.
　訳：このオプションの設定は推奨されません。TypeScript language server に沿った、Vite のファイル単位の tsconfig 検出を上書きしてしまうためです。設定対象のファイルの近くに `tsconfig.json` を置き、マルチプロジェクト構成では TypeScript の `references` を使う方法を選んでください。

(19) If the goal is to remap imports, prefer `resolve.alias` or the `imports` and `exports` fields in `package.json` instead of selecting a tsconfig solely for `compilerOptions.paths`. Use this option only when automatic discovery cannot identify the intended configuration.
　訳：import を別のパスに対応付け直すことが目的なら、`compilerOptions.paths` のためだけに tsconfig を指定するのではなく、`resolve.alias` か、`package.json` の `imports` と `exports` フィールドを使ってください。このオプションは、自動検出では意図した設定を特定できない場合にのみ使用してください。

### 用語集

- 段落 4：middlewares（middleware）＝ミドルウェア(リクエストとレスポンスの間で処理を挟む仕組み)
- 段落 4：fallback（fallback）＝代替の処理、フォールバック
- 段落 8：Experimental（experimental）＝実験的な
- 段落 11：integration（integration）＝統合、連携
- 段落 11：inspecting（inspect）＝調査する、詳しく確認する
- 段落 11：dependency（dependency）＝依存パッケージ
- 段落 11：limit（limit）＝制限する、限定する
- 段落 16：Relative paths（relative path）＝相対パス
- 段落 16：resolved（resolve）＝解決される(基準となる場所から実際のパスが決まる)
- 段落 17：discovers（discover）＝自動的に見つける、検出する
- 段落 18：discouraged（discourage）＝推奨されない、勧められない
- 段落 18：overrides（override）＝上書きする、優先して置き換える
- 段落 18：aligned with（be aligned with）＝〜に沿っている、〜と一致している
- 段落 18：Prefer（prefer）＝〜の方を選ぶ、〜を優先して使う
- 段落 19：remap（remap）＝別の場所に割り当て直す
- 段落 19：solely（solely）＝〜だけのために、単に
- 段落 19：intended（intended）＝意図された、目的とする

## 問題 2866：`tsc`, the TypeScript compiler（319 語）

- TypeScript 公式ドキュメント（CC-BY-4.0）・Easy・https://github.com/microsoft/typescript-website/blob/v2/packages/documentation/copy/en/handbook-v2/Basics.md

**Q1**（main_idea）What is the main purpose of this section?
　このセクションの主な目的は何ですか。
- **A. To guide readers through installing and running tsc and seeing what it produces**　（tsc のインストールと実行の手順、そして tsc が何を生成するかを読者に案内すること）
- B. To teach readers how to add type annotations so that tsc stops reporting errors　（tsc がエラーを報告しなくなるように型注釈を追加する方法を読者に教えること）
- C. To show that a TypeScript hello world needs far more setup than one in JavaScript　（TypeScript の hello world が JavaScript のものよりはるかに多くのセットアップを必要とすることを示すこと）
- D. To compare tsc with other compilers and show that it generates the fastest output　（tsc を他のコンパイラと比較し、最も高速な出力を生成することを示すこと）
- 正解 A（検証モデル A）
- 根拠（段落 1）：Let's get acquainted with our new friend `tsc`, the TypeScript compiler.
- 解説：このセクションは tsc を入手し、簡単なプログラムに対して実行し、出力されるファイルやエラーを確認していく流れの紹介です。他のコンパイラとの比較や速度には触れていません。型注釈の追加方法は説明されていません。また hello world は JavaScript と同じ見た目で「no frills」だと述べられているため、セットアップが多く必要だという内容は本文と矛盾します。

**Q2**（detail）According to the passage, why did nothing appear in the console after running `tsc hello.ts` the first time?
　本文によると、最初に `tsc hello.ts` を実行したとき、コンソールに何も表示されなかったのはなぜですか。
- **A. The program had no type problems, so the compiler had no messages to display.**　（プログラムに型の問題がなかったので、コンパイラには表示すべきメッセージがなかった。）
- B. The compiler sent its messages to hello.js because the program contained a type error.　（プログラムに型エラーがあったため、コンパイラはメッセージを hello.js に送った。）
- C. The program was too short for the compiler to check, so it skipped the type check.　（プログラムが短すぎてコンパイラがチェックできず、型チェックをスキップした。）
- D. The compiler found a type problem but shows it only when the file is run with Node.　（コンパイラは型の問題を見つけたが、ファイルを Node で実行したときにしか表示しない。）
- 正解 A（検証モデル A）
- 根拠（段落 6）：Well, there were no type errors, so we didn't get any output in our console since there was nothing to report.
- 解説：段落 6 では、型エラーがなく報告すべきことがなかったためコンソールに何も出力されなかったと説明されています。型エラーがあったという選択肢は本文と逆です。プログラムが短すぎてチェックをスキップしたという記述はありません。Node で実行したときに初めて問題が表示されるという記述もありません。

**Q3**（vocabulary）The phrase "no frills" in paragraph 4 is closest in meaning to ...
　段落 4 の「no frills」に最も近い意味はどれですか。
- A. without any output in the console
- B. without a separate installation step
- **C. without extra decoration or special features**
- D. without comments in the source file
- 正解 C（検証モデル C）
- 根拠（段落 4）：Notice there are no frills here; this "hello world" program looks identical to what you'd write for a "hello world" program in JavaScript.
- 解説：「no frills」は余計な飾りや特別な機能がないことを表します。直後で JavaScript の hello world と同じ見た目だと述べられており、シンプルさを指していることがわかります。「without any output in the console」「without a separate installation step」「without comments in the source file」は出力・インストール・コメントの有無の話で、飾りの無い簡素さという意味ではありません。

**Q4**（purpose）Why does the author rewrite `hello.ts` with the `greet` function?
　著者はなぜ `hello.ts` を `greet` 関数を使ったものに書き換えているのですか。
- A. To show that tsc removes comments from the code when it generates the JavaScript file　（JavaScript ファイルを生成するとき、tsc がコードからコメントを削除することを示すため）
- B. To show that tsc can be run from a local package instead of a global install　（tsc をグローバルインストールではなくローカルのパッケージから実行できることを示すため）
- **C. To show that tsc reports a type error when a function is called with a missing argument**　（関数が引数を欠いて呼び出されたとき、tsc が型エラーを報告することを示すため）
- D. To show how tsc keeps multi-line code readable when it writes the output file　（出力ファイルを書き出すとき、tsc が複数行のコードを読みやすく保つ方法を示すため）
- 正解 C（検証モデル C）
- 根拠（段落 9）：What about if we did introduce a type-checking error?
- 解説：著者は「型チェックのエラーを入れたらどうなるか」と問いかけ、`greet` を引数不足で呼び出すコードを書いて、tsc がエラーを出すことを見せています。コメントは tsc が残そうとすると述べられているので、コメント削除という選択肢は誤りです。複数行のコードの扱いは段落 8 で触れられた別の話です。ローカル実行は段落 2 の話で、この例の目的ではありません。

### 本文と和訳

### `tsc`, the TypeScript compiler
　訳：`tsc`、TypeScript コンパイラ

(1) We've been talking about type-checking, but we haven't yet used our type-checker. Let's get acquainted with our new friend `tsc`, the TypeScript compiler. First we'll need to grab it via npm.
　訳：ここまで型チェックについて話してきましたが、まだ型チェッカーを実際に使ってはいません。新しい仲間である TypeScript コンパイラ `tsc` に慣れていきましょう。まず、npm で入手する必要があります。

```
npm install -g typescript
```

(2) > This installs the TypeScript Compiler `tsc` globally. You can use `npx` or similar tools if you'd prefer to run `tsc` from a local `node_modules` package instead.
　訳：これで TypeScript コンパイラ `tsc` がグローバルにインストールされます。代わりにローカルの `node_modules` パッケージから `tsc` を実行したい場合は、`npx` や同様のツールを使うこともできます。

(3) Now let's move to an empty folder and try writing our first TypeScript program: `hello.ts`:
　訳：では、空のフォルダに移動して、最初の TypeScript プログラム `hello.ts` を書いてみましょう。

```
// Greets the world.
console.log("Hello world!");
```

(4) Notice there are no frills here; this "hello world" program looks identical to what you'd write for a "hello world" program in JavaScript. And now let's type-check it by running the command `tsc` which was installed for us by the `typescript` package.
　訳：ここには余計な飾りが一切ないことに注目してください。この「hello world」プログラムは、JavaScript で「hello world」プログラムを書くときとまったく同じに見えます。では、`typescript` パッケージによってインストールされた `tsc` コマンドを実行して、型チェックをしてみましょう。

```
tsc hello.ts
```

(5) Tada!
　訳：じゃーん!

(6) Wait, "tada" what exactly? We ran `tsc` and nothing happened! Well, there were no type errors, so we didn't get any output in our console since there was nothing to report.
　訳：待ってください、「じゃーん」って一体何が? `tsc` を実行したのに何も起きませんでした! 実は、型エラーがなく、報告することが何もなかったので、コンソールには何も出力されなかったのです。

(7) But check again - we got some file output instead. If we look in our current directory, we'll see a `hello.js` file next to `hello.ts`. That's the output from our `hello.ts` file after `tsc` compiles or transforms it into a plain JavaScript file. And if we check the contents, we'll see what TypeScript spits out after it processes a `.ts` file:
　訳：でももう一度確認してください。代わりにファイルが出力されています。現在のディレクトリを見ると、`hello.ts` の隣に `hello.js` ファイルがあるはずです。これは、`tsc` が `hello.ts` をコンパイル、つまり変換して作った、ふつうの JavaScript ファイルです。中身を確認すると、TypeScript が `.ts` ファイルを処理した後に吐き出すものがわかります。

```
// Greets the world.
console.log("Hello world!");
```

(8) In this case, there was very little for TypeScript to transform, so it looks identical to what we wrote. The compiler tries to emit clean readable code that looks like something a person would write. While that's not always so easy, TypeScript indents consistently, is mindful of when our code spans across different lines of code, and tries to keep comments around.
　訳：今回は TypeScript が変換するものがほとんどなかったため、書いたものとまったく同じに見えます。コンパイラは、人が書いたように見える、きれいで読みやすいコードを出力しようとします。それが常に簡単とは限りませんが、TypeScript は一貫してインデントし、コードが複数行にまたがる場合にも配慮し、コメントを残すようにしています。

(9) What about if we did introduce a type-checking error? Let's rewrite `hello.ts`:
　訳：では、型チェックのエラーをわざと入れたらどうなるでしょうか。`hello.ts` を書き換えてみましょう。

```
// @noErrors
// This is an industrial-grade general-purpose greeter function:
function greet(person, date) {
  console.log(`Hello ${person}, today is ${date}!`);
}

greet("Brendan");
```

(10) If we run `tsc hello.ts` again, notice that we get an error on the command line!
　訳：もう一度 `tsc hello.ts` を実行すると、コマンドラインにエラーが表示されることに注目してください!

```
Expected 2 arguments, but got 1.
```

(11) TypeScript is telling us we forgot to pass an argument to the `greet` function, and rightfully so. So far we've only written standard JavaScript, and yet type-checking was still able to find problems with our code. Thanks TypeScript!
　訳：TypeScript は、`greet` 関数に引数を渡し忘れたと教えてくれています。それももっともなことです。ここまで書いたのは標準的な JavaScript だけですが、それでも型チェックはコードの問題を見つけることができました。ありがとう、TypeScript!

### 用語集

- 段落 1：talking about（talk about）＝〜について話す、〜を話題にする
- 段落 1：get acquainted with（get acquainted with）＝〜と知り合いになる、〜に慣れ親しむ
- 段落 1：grab（grab）＝〜を入手する、手に入れる
- 段落 2：globally（globally）＝グローバルに(システム全体で使えるように)
- 段落 4：no frills（no frills）＝余計な飾りや機能がない
- 段落 4：identical（identical）＝まったく同じの
- 段落 7：transforms（transform）＝〜を変換する
- 段落 7：spits out（spit out）＝〜を吐き出す、出力する
- 段落 8：emit（emit）＝〜を出力する、生成する
- 段落 8：indents（indent）＝インデント(字下げ)をする
- 段落 8：mindful of（be mindful of）＝〜に注意を払っている、〜を意識している
- 段落 8：spans（span）＝(範囲に)わたる、またがる
- 段落 11：rightfully so（rightfully so）＝当然のことながら、それももっともで

## 問題 2868：Erased Types（249 語）

- TypeScript 公式ドキュメント（CC-BY-4.0）・Easy・https://github.com/microsoft/typescript-website/blob/v2/packages/documentation/copy/en/handbook-v2/Basics.md

**Q1**（main_idea）What is the main point of this passage?
　この文章の主旨は何ですか。
- A. Browsers can run TypeScript directly, but the compiler rewrites nullish coalescing for better performance.　（ブラウザは TypeScript を直接実行できるが、コンパイラはパフォーマンス向上のために nullish coalescing を書き換える。）
- **B. The compiler strips type annotations and can rewrite newer syntax depending on the chosen target.**　（コンパイラは型注釈を取り除き、選択されたターゲットに応じて新しい構文を書き換えることができる。）
- C. The compiler turns type annotations into runtime checks and rewrites syntax for older browsers by default.　（コンパイラは型注釈を実行時チェックに変換し、デフォルトで古いブラウザ向けに構文を書き換える。）
- D. Type annotations are kept in the output, while newer syntax is rewritten to ES2015 by default.　（型注釈は出力に残り、新しい構文はデフォルトで ES2015 に書き換えられる。）
- 正解 B（検証モデル B）
- 根拠（段落 5）：Most TypeScript-specific code gets erased away, and likewise, here our type annotations were completely erased.
- 解説：この文章は、コンパイル時に型注釈が消えること、そして `--target` の指定に応じて新しい構文が古い構文に書き換えられること(downleveling)を説明している。型注釈を実行時チェックに変換するという記述はなく、型注釈は出力から消える。デフォルトのターゲットは ES2015 ではなく最新の安定版 ECMAScript であり、新しい構文はそのまま保たれる。ブラウザは TypeScript を直接実行できず、書き換えの理由もパフォーマンスではない。

**Q2**（vocabulary）The word "intact" in paragraph 11 is closest in meaning to ...
　段落 11 の「intact」に最も近い意味はどれですか。
- A. simplified
- B. hidden
- C. documented
- **D. unchanged**
- 正解 D（検証モデル D）
- 根拠（段落 11）：By default, TypeScript targets the latest stable ECMAScript version, keeping modern JavaScript syntax intact.
- 解説：「keeping modern JavaScript syntax intact」は、デフォルトでは最新の ECMAScript をターゲットにするため、モダンな構文が書き換えられずそのまま残ることを表す。したがって intact は「変更されていない」に最も近い。「simplified」（簡単にされた）・「hidden」（隠された）・「documented」（文書に書かれた）は、元のまま残るという文脈に合わない。

**Q3**（detail）What happens to `date ?? new Date()` when you run `tsc hello.ts` without any target option?
　ターゲットのオプションを指定せずに `tsc hello.ts` を実行すると、`date ?? new Date()` はどうなりますか。
- A. It is converted to an older form, because the compiler assumes ES6 runtimes when no option is given.　（オプションが指定されない場合、コンパイラは ES6 のランタイムを想定するため、古い形式に変換される。）
- **B. It is left in its modern form, because the compiler aims at the newest stable release of the language.**　（コンパイラは言語の最新の安定版を対象にするため、モダンな形式のまま残される。）
- C. It is expanded into a longer conditional check, because the `date` parameter is optional.　（`date` パラメータが省略可能なので、より長い条件チェックに展開される。）
- D. It is removed from the output, because the compiler erases expressions related to types.　（コンパイラは型に関連する式を消去するため、出力から取り除かれる。）
- 正解 B（検証モデル B）
- 根拠（段落 11）：By default, TypeScript targets the latest stable ECMAScript version, keeping modern JavaScript syntax intact.
- 解説：段落 11 によると、デフォルトでは TypeScript は最新の安定版 ECMAScript をターゲットにし、モダンな構文をそのまま保つ。そのため `tsc hello.ts` の出力でも `date ?? new Date()` は書き換えられない。デフォルトが ES2015 だという選択肢は誤りで、長い条件チェックへの書き換えは `--target es2015` を指定したときに起きる。オプション引数であることは理由ではない。式が消えるのではなく、消えるのは型注釈だけである。

### 本文と和訳

### Erased Types
　訳：消去される型

(1) Let's take a look at what happens when we compile the above function `greet` with `tsc --target es2015` to output JavaScript:
　訳：上記の関数 `greet` を `tsc --target es2015` でコンパイルして JavaScript を出力すると何が起きるか見てみましょう。

```
// @showEmit
// @target: es2015
function greet(person: string, date?: Date) {
  console.log(`Hello ${person}, today is ${(date ?? new Date()).toDateString()}!`);
}

greet("Maddison", new Date());
```

(2) Notice two things here:
　訳：ここで2つの点に注目してください。

(3) - Our `person` and `date` parameters no longer have type annotations.
　訳：`person` と `date` パラメータには、もう型注釈がありません。

(4) - Our `date ?? new Date()` expression was converted to a longer conditional check (`date !== null && date !== void 0 ? date : new Date()`).
　訳：`date ?? new Date()` という式は、より長い条件チェック(`date !== null && date !== void 0 ? date : new Date()`)に変換されました。

(5) More on that second point later, but let's now focus on that first point. Type annotations aren't part of JavaScript (or ECMAScript to be pedantic), so there really aren't any browsers or other runtimes that can just run TypeScript unmodified. That's why TypeScript needs a compiler in the first place - it needs some way to strip out or transform any TypeScript-specific code so that you can run it. Most TypeScript-specific code gets erased away, and likewise, here our type annotations were completely erased.
　訳：2つ目の点については後で詳しく説明しますが、まず1つ目の点に注目しましょう。型注釈は JavaScript(厳密に言えば ECMAScript)の一部ではないため、TypeScript を変更せずにそのまま実行できるブラウザやその他のランタイムは実際には存在しません。そもそも TypeScript にコンパイラが必要なのはそのためです。TypeScript 固有のコードを取り除くか変換して、実行できるようにする手段が必要なのです。TypeScript 固有のコードのほとんどは消去され、同様にここでも型注釈は完全に消去されました。

(6) > Remember: Type annotations never change the runtime behavior of your program.
　訳：覚えておいてください。型注釈がプログラムの実行時の動作を変えることは決してありません。

### Downleveling
　訳：ダウンレベリング

(7) One other difference from the above was that our nullish coalescing expression was rewritten from
　訳：上記からもう1つ異なる点は、nullish coalescing を使った式が次のように書き換えられたことです。

```
(date ?? new Date()).toDateString();
```

(8) to
　訳：から

```
(date !== null && date !== void 0 ? date : new Date()).toDateString();
```

(9) Why did this happen?
　訳：なぜこのようなことが起きたのでしょうか。

(10) Nullish coalescing (`??`) is a feature from ECMAScript 2020. TypeScript has the ability to rewrite code from newer versions of ECMAScript to older ones such as ECMAScript 2015 (a.k.a. ES6). This process of moving from a newer or "higher" version of ECMAScript down to an older or "lower" one is sometimes called downleveling.
　訳：Nullish coalescing(`??`)は ECMAScript 2020 の機能です。TypeScript には、新しいバージョンの ECMAScript のコードを、ECMAScript 2015(別名 ES6)のような古いバージョンに書き換える機能があります。新しい、つまり「高い」バージョンの ECMAScript から古い、つまり「低い」バージョンへ移行するこの処理は、ダウンレベリングと呼ばれることがあります。

(11) Running with `--target es2015` changes TypeScript to target ECMAScript 2015, meaning code should be able to run wherever ECMAScript 2015 is supported. By default, TypeScript targets the latest stable ECMAScript version, keeping modern JavaScript syntax intact. So running `tsc hello.ts` (or `tsc --target es2020 hello.ts`) gives us the following output:
　訳：`--target es2015` を付けて実行すると、TypeScript は ECMAScript 2015 を対象にするようになり、ECMAScript 2015 がサポートされている環境ならどこでもコードが動くはずです。デフォルトでは、TypeScript は最新の安定版 ECMAScript を対象にし、モダンな JavaScript 構文をそのまま保ちます。そのため `tsc hello.ts`(または `tsc --target es2020 hello.ts`)を実行すると、次の出力が得られます。

```
function greet(person, date) {
  console.log(`Hello ${person}, today is ${(date ?? new Date()).toDateString()}!`);
}
greet("Maddison", new Date());
```

### 用語集

- 段落 1：take a look at（take a look at）＝〜を見てみる、調べてみる
- 段落 3：type annotations（type annotation）＝型注釈(変数や引数に付ける型の指定)
- 段落 5：focus on（focus on）＝〜に注目する、集中する
- 段落 5：pedantic（pedantic）＝細かい点にこだわる、厳密に言えば
- 段落 5：unmodified（unmodified）＝変更されていない、そのままの
- 段落 5：in the first place（in the first place）＝そもそも
- 段落 5：strip out（strip out）＝〜を取り除く
- 段落 5：erased away（erase away）＝消し去られる
- 段落 5：likewise（likewise）＝同様に
- 段落 7：nullish coalescing（nullish coalescing）＝Null合体(null または undefined のときに代替値を使う演算 `??`)
- 段落 7：rewritten（rewrite）＝書き換えられた
- 段落 10：a.k.a.（a.k.a.）＝別名〜、通称〜
- 段落 10：downleveling（downlevel）＝新しい版の構文を古い版に書き換えること
- 段落 11：targets（target）＝(出力の対象バージョンとして)〜を対象にする
- 段落 11：intact（intact）＝そのままの状態で、変更されずに

## 問題 2899：Debugging（248 語）

- FastAPI 公式ドキュメント（MIT）・Easy・https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/debugging.md

**Q1**（main_idea）What is the main purpose of `__name__ == "__main__"` according to the passage?
　本文によると、`__name__ == "__main__"` の主な目的は何ですか。
- A. To let the editor's debugger find the file that contains the application's routes.　（エディタのデバッガが、アプリケーションのルートを含むファイルを見つけられるようにすること。）
- B. To make Python create the `__name__` variable before any other file is imported.　（他のファイルがインポートされる前に、Python に `__name__` 変数を作らせること。）
- C. To run certain code only when another file imports the file, not when it is started directly.　（特定のコードを、別のファイルがそのファイルをインポートしたときだけ実行し、直接起動されたときは実行しないようにすること。）
- **D. To run certain code only when the file is started directly, not when another file imports it.**　（特定のコードを、ファイルが直接起動されたときだけ実行し、別のファイルからインポートされたときは実行しないようにすること。）
- 正解 D（検証モデル D）
- 根拠（段落 3）：The main purpose of the `__name__ == "__main__"` is to have some code that is executed when your file is called with:
- 解説：段落 3〜4 によると、`__name__ == "__main__"` の主な目的は、ファイルが `python myapp.py` のように直接呼ばれたときだけ実行されるコードを用意することで、他のファイルがインポートしたときには実行されません。「インポートされたときだけ実行する」という選択肢は条件が逆です。デバッガがファイルを見つけるための仕組みだという選択肢や、`__name__` の作成タイミングを制御するという選択肢は、本文に書かれていません。

**Q2**（detail）What happens to the `uvicorn.run` line in `myapp.py` when `importer.py` imports `myapp`?
　`importer.py` が `myapp` をインポートすると、`myapp.py` の `uvicorn.run` の行はどうなりますか。
- **A. It is skipped, because `__name__` in `myapp.py` holds a value other than `"__main__"`.**　（`myapp.py` 内の `__name__` が `"__main__"` 以外の値になるため、その行は実行されない。）
- B. It runs first, because the import sets `__name__` in `myapp.py` to `"__main__"`.　（インポートによって `myapp.py` 内の `__name__` が `"__main__"` に設定されるため、その行が最初に実行される。）
- C. It runs, but the server starts on a different port than when `myapp.py` is run directly.　（その行は実行されるが、サーバーは `myapp.py` を直接実行したときとは別のポートで起動する。）
- D. It is skipped, because Python does not create `__name__` for files that are imported.　（インポートされたファイルには Python が `__name__` を作成しないため、その行は実行されない。）
- 正解 A（検証モデル A）
- 根拠（段落 12）：the automatically created variable `__name__` inside of `myapp.py` will not have the value `"__main__"`
- 解説：段落 12〜14 によると、`importer.py` が `myapp` をインポートした場合、`myapp.py` 内の自動的に作られる `__name__` は `"__main__"` という値にならず、そのため `uvicorn.run` の行は実行されません。`__name__` が作られないという選択肢は誤りで、変数は作られますが値が異なるだけです。インポートで `"__main__"` になるという選択肢は逆です。ポートが変わるという内容は本文にありません。

**Q3**（vocabulary）The phrase "shows up" in paragraph 26 is closest in meaning to ...
　段落 26 の「shows up」に最も近い意味はどれですか。
- A. is refreshed
- B. closes
- C. is hidden
- **D. appears**
- 正解 D（検証モデル D）
- 根拠（段落 26）：Then a context menu shows up.
- 解説：PyCharm で「Debug...」を選んだ後に「コンテキストメニューが shows up する」という流れなので、「現れる、表示される」の意味です。「閉じる」や「隠れる」では手順として続きません。また、メニューが更新されるという意味でもありません。

### 本文と和訳

### Debugging
　訳：デバッグ

(1) You can connect the debugger in your editor, for example with Visual Studio Code or PyCharm.
　訳：Visual Studio Code や PyCharm など、お使いのエディタのデバッガを接続できます。

### Call `uvicorn`
　訳：`uvicorn` を呼び出す

(2) In your FastAPI application, import and run `uvicorn` directly.
　訳：FastAPI アプリケーションの中で、`uvicorn` を直接インポートして実行します。

### About `__name__ == "__main__"`
　訳：`__name__ == "__main__"` について

(3) The main purpose of the `__name__ == "__main__"` is to have some code that is executed when your file is called with:
　訳：`__name__ == "__main__"` の主な目的は、次のようにファイルが呼び出されたときに実行されるコードを用意することです。

```
$ uv run python myapp.py
```

(4) but is not called when another file imports it, like in:
　訳：ただし、次のように別のファイルがそのファイルをインポートした場合は、実行されません。

```
from myapp import app
```

### More details
　訳：詳細

(5) Let's say your file is named `myapp.py`.
　訳：ファイル名が `myapp.py` だとしましょう。

(6) If you run it with:
　訳：次のように実行すると、

```
$ uv run python myapp.py
```

(7) then the internal variable `__name__` in your file, created automatically by Python, will have as value the string `"__main__"`.
　訳：Python によって自動的に作られる、そのファイル内の内部変数 `__name__` の値は、文字列 `"__main__"` になります。

(8) So, the section:
　訳：したがって、次の部分が、

```
    uvicorn.run(app, host="0.0.0.0", port=8000)
```

(9) will run.
　訳：実行されます。

(10) This won't happen if you import that module (file).
　訳：そのモジュール(ファイル)をインポートした場合は、これは起こりません。

(11) So, if you have another file `importer.py` with:
　訳：では、次の内容を持つ別のファイル `importer.py` があるとします。

```
from myapp import app

# Some more code
```

(12) in that case, the automatically created variable `__name__` inside of `myapp.py` will not have the value `"__main__"`.
　訳：この場合、`myapp.py` 内の自動的に作られる変数 `__name__` は、値 `"__main__"` にはなりません。

(13) So, the line:
　訳：したがって、次の行は、

```
    uvicorn.run(app, host="0.0.0.0", port=8000)
```

(14) will not be executed.
　訳：実行されません。

(15) For more information, check the official Python docs.
　訳：詳しくは、Python の公式ドキュメントを確認してください。

### Run your code with your debugger
　訳：デバッガでコードを実行する

(16) Because you are running the Uvicorn server directly from your code, you can call your Python program (your FastAPI application) directly from the debugger.
　訳：コードから Uvicorn サーバーを直接実行しているため、デバッガから Python プログラム(FastAPI アプリケーション)を直接呼び出せます。

(17) For example, in Visual Studio Code, you can:
　訳：たとえば Visual Studio Code では、次のようにできます。

(18) - Go to the "Debug" panel.
　訳：「Debug」パネルを開く。

(19) - "Add configuration...".
　訳：「Add configuration...」を選ぶ。

(20) - Select "Python"
　訳：「Python」を選択する。

(21) - Run the debugger with the option "`Python: Current File (Integrated Terminal)`".
　訳：オプション「`Python: Current File (Integrated Terminal)`」でデバッガを実行する。

(22) It will then start the server with your FastAPI code, stop at your breakpoints, etc.
　訳：すると、FastAPI のコードでサーバーが起動し、ブレークポイントなどで停止します。

(23) If you use PyCharm, you can:
　訳：PyCharm を使う場合は、次のようにできます。

(24) - Open the "Run" menu.
　訳：「Run」メニューを開く。

(25) - Select the option "Debug...".
　訳：オプション「Debug...」を選択する。

(26) - Then a context menu shows up.
　訳：すると、コンテキストメニューが表示される。

(27) - Select the file to debug (in this case, `main.py`).
　訳：デバッグするファイルを選択する(この例では `main.py`)。

(28) It will then start the server with your FastAPI code, stop at your breakpoints, etc.
　訳：すると、FastAPI のコードでサーバーが起動し、ブレークポイントなどで停止します。

### 用語集

- 段落 1：debugger（debugger）＝デバッガ(プログラムの不具合を調べるためのツール)
- 段落 2：directly（directly）＝直接に、他を介さずに
- 段落 3：executed（execute）＝実行される
- 段落 5：Let's say（let's say）＝たとえば〜だとしよう、〜と仮定しよう
- 段落 7：automatically（automatically）＝自動的に
- 段落 10：module（module）＝モジュール(Python のファイル単位の部品)
- 段落 18：Go to（go to）＝〜へ移動する、〜を開く
- 段落 19：configuration（configuration）＝設定、構成
- 段落 22：stop at（stop at）＝〜で止まる
- 段落 22：breakpoints（breakpoint）＝ブレークポイント(デバッグ時に実行を一時停止させる位置)
- 段落 26：context menu（context menu）＝コンテキストメニュー(操作対象に応じて表示されるメニュー)
- 段落 26：shows up（show up）＝表示される、現れる

## 問題 2319：Lifespan Dependencies（268 語）

- FastAPI 公式ドキュメント（MIT）・Easy・https://github.com/fastapi/fastapi/blob/master/docs/en/docs/advanced/lifespan.md

**Q1**（main_idea）What is the main purpose of this passage?
　この文章の主な目的は何ですか。
- A. It shows how to create a new resource for each request and close it when the response ends.　（リクエストごとに新しいリソースを作成し、レスポンスが終わったらそれを閉じる方法を示している。）
- B. It explains how to restart the app automatically whenever a new version is published on GitHub.　（GitHub で新しいバージョンが公開されるたびに、アプリを自動的に再起動する方法を説明している。）
- **C. It shows how to set up a resource once when the app starts and reuse it for requests.**　（アプリの起動時にリソースを一度だけセットアップし、それをリクエストで再利用する方法を示している。）
- D. It describes how several worker processes can use one common HTTP client created in the main process.　（複数のワーカープロセスが、メインプロセスで作成された 1 つの共通 HTTP クライアントを使う方法を説明している。）
- 正解 C（検証モデル C）
- 根拠（段落 1）：Use `Depends(your_dependency, scope="lifespan")` to create a resource once at startup and share it across requests.
- 解説：この文書は、`scope="lifespan"` の依存関係で起動時にリソースを一度だけ作り、複数のリクエストで共有する方法を説明しています。「リクエストごとに新しいリソースを作る」は、共有するという趣旨と逆です。「新バージョン公開のたびにアプリを再起動する」は誤りで、段落 12 では再起動しなくても新しいバージョンが反映されるとあります。「ワーカーが 1 つのクライアントを共通で使う」も誤りで、段落 10 では各ワーカーが自分のクライアントを持つと述べています。

**Q2**（detail）According to the passage, when does FastAPI run the cleanup code of a lifespan dependency that uses `yield`?
　この文章によると、`yield` を使う lifespan dependency のクリーンアップ用コードを FastAPI が実行するのはいつですか。
- **A. The code after `yield` is executed when the application stops running.**　（`yield` の後ろのコードは、アプリケーションが停止するときに実行される。）
- B. The code after `yield` runs at the end of every request to release the resource.　（`yield` の後ろのコードは、リソースを解放するために各リクエストの終了時に実行される。）
- C. The code before `yield` runs at shutdown, while the code after it runs at startup.　（`yield` の前のコードはシャットダウン時に実行され、後ろのコードは起動時に実行される。）
- D. The code after `yield` runs once at startup, right before the first request arrives.　（`yield` の後ろのコードは、最初のリクエストが届く直前の起動時に一度だけ実行される。）
- 正解 A（検証モデル A）
- 根拠（段落 2）：FastAPI runs that cleanup at shutdown.
- 解説：段落 2 によると、`yield` の後ろに書いたクリーンアップ処理は、FastAPI がシャットダウン時に実行します。「起動時に実行される」「各リクエストの終了時に実行される」は、lifespan dependency がアプリの起動から終了まで共有されるという説明と合いません。`yield` の前後の役割を入れ替えた選択肢も、前の部分が起動時に動く処理で、後ろがクリーンアップだという内容に反します。

**Q3**（detail）Why can a newly published release appear without restarting the app?
　新しく公開されたリリースが、アプリを再起動しなくても表示されるのはなぜですか。
- A. FastAPI calls `github_client()` again at the start of each request and then closes it.　（FastAPI は各リクエストの開始時に `github_client()` をもう一度呼び出し、その後で閉じる。）
- B. Both routes store the latest release at startup, so users must restart the app to see changes.　（両方のルートは最新のリリースを起動時に保存するので、変更を見るにはユーザーがアプリを再起動する必要がある。）
- **C. A regular dependency looks up the release every time a request arrives, using the shared client.**　（通常の依存関係が、共有クライアントを使って、リクエストが届くたびにリリース情報を取得する。）
- D. The lifespan dependency refreshes the client's open connections whenever a new version appears on GitHub.　（lifespan dependency が、GitHub に新しいバージョンが現れるたびにクライアントの開いている接続を更新する。）
- 正解 C（検証モデル C）
- 根拠（段落 12）：This regular dependency uses the shared client to fetch the release on each request, so a newly published version appears without restarting the app.
- 解説：段落 12 によると、`get_latest_release()` は通常の依存関係で、共有クライアントを使って各リクエストごとにリリースを取得します。そのため、再起動しなくても新しいバージョンが反映されます。「`github_client()` を各リクエストで呼び直す」は誤りで、これは起動時に一度だけ呼ばれます。「リリースを起動時に保存する」も、リクエストごとに取得するという説明と矛盾します。「接続を更新する」という説明は文章にありません。

### 本文と和訳

### Lifespan Dependencies
　訳：Lifespan Dependencies

(1) Use `Depends(your_dependency, scope="lifespan")` to create a resource once at startup and share it across requests. This is a lifespan dependency. Its value stays available throughout the application's lifespan, from startup to shutdown.
　訳：`Depends(your_dependency, scope="lifespan")` を使うと、起動時にリソースを一度だけ作成し、それをリクエスト間で共有できます。これが lifespan dependency です。その値は、起動から終了までのアプリケーションのライフスパンの間ずっと利用できます。

(2) You can write the dependency with `def` or `async def`. If the resource needs no cleanup, `return` it. Otherwise, `yield` it and put the cleanup after `yield`. FastAPI runs that cleanup at shutdown.
　訳：依存関係は `def` でも `async def` でも書けます。リソースにクリーンアップが不要なら、`return` で返します。そうでなければ `yield` で渡し、クリーンアップ処理を `yield` の後ろに書きます。FastAPI はそのクリーンアップをシャットダウン時に実行します。

(3) Some use cases include:
　訳：主なユースケースには次のようなものがあります。

(4) - Database connection pools.
　訳：データベースのコネクションプール。

(5) - HTTP clients.
　訳：HTTP クライアント。

(6) - Machine Learning models.
　訳：機械学習モデル。

### Share an HTTP client across requests
　訳：リクエスト間で HTTP クライアントを共有する

(7) Suppose you want an update checker to read the latest FastAPI version and users to be able to read what changed. You can serve the version as JSON at `/version` and the release notes as text at `/release-notes`. Both need the latest release from GitHub. Sharing one HTTP client lets them reuse open connections to GitHub.
　訳：アップデートチェッカーに最新の FastAPI バージョンを読み取らせ、ユーザーには変更内容を読めるようにしたいとします。バージョンは `/version` で JSON として、リリースノートは `/release-notes` でテキストとして提供できます。どちらも GitHub から最新のリリースを取得する必要があります。1 つの HTTP クライアントを共有すれば、GitHub への開いている接続を再利用できます。

(8) Install the HTTP client with `uv add httpx2`, then run the app with `uv run fastapi dev`.
　訳：`uv add httpx2` で HTTP クライアントをインストールし、`uv run fastapi dev` でアプリを起動します。

(9) Open `/version` to see the latest version, then `/release-notes` to read about that release.
　訳：`/version` を開いて最新のバージョンを確認し、次に `/release-notes` を開いてそのリリースについて読みます。

### Choose what runs at startup
　訳：起動時に実行する内容を選ぶ

(10) `Depends(github_client, scope="lifespan")` tells FastAPI to call `github_client()` once at startup. The `async with` block opens the client, and `yield` makes it available to requests. At shutdown the block exits and closes the client. If you run multiple worker processes, each worker has its own client.
　訳：`Depends(github_client, scope="lifespan")` は、起動時に `github_client()` を一度だけ呼び出すよう FastAPI に指示します。`async with` ブロックがクライアントを開き、`yield` がそれをリクエストから利用できるようにします。シャットダウン時にはブロックが終了し、クライアントが閉じられます。複数のワーカープロセスを実行する場合は、各ワーカーがそれぞれ自分のクライアントを持ちます。

(11) A lifespan dependency can itself depend on other lifespan dependencies. Here, `github_client()` needs the GitHub API URL, so it declares `github_api_url` with `scope="lifespan"` too. FastAPI gets the URL first and passes it to `github_client()`.
　訳：lifespan dependency は、それ自体が他の lifespan dependency に依存することもできます。ここでは `github_client()` が GitHub API の URL を必要とするため、`github_api_url` も `scope="lifespan"` で宣言しています。FastAPI はまず URL を取得し、それを `github_client()` に渡します。

(12) Both path operations declare `get_latest_release()` through `ReleaseDep`. This regular dependency uses the shared client to fetch the release on each request, so a newly published version appears without restarting the app.
　訳：どちらのパスオペレーションも、`ReleaseDep` を通じて `get_latest_release()` を宣言しています。この通常の依存関係は、共有クライアントを使って各リクエストでリリースを取得するため、新しく公開されたバージョンはアプリを再起動しなくても表示されます。

(13) To test both routes with a known release, see Testing Lifespan Dependencies.
　訳：既知のリリースで両方のルートをテストするには、Testing Lifespan Dependencies を参照してください。

### 用語集

- 段落 1：lifespan（lifespan）＝ライフスパン(アプリケーションが起動してから終了するまでの期間)
- 段落 1：throughout（throughout）＝〜の間ずっと
- 段落 1：shutdown（shutdown）＝(アプリケーションの)終了、シャットダウン
- 段落 2：cleanup（cleanup）＝後片付け、クリーンアップ処理
- 段落 2：Otherwise（otherwise）＝そうでなければ
- 段落 4：connection pools（connection pool）＝コネクションプール(再利用するために接続をためておく仕組み)
- 段落 7：Suppose（suppose）＝〜だと仮定する
- 段落 7：release notes（release notes）＝リリースノート(バージョンの変更内容をまとめた文書)
- 段落 7：reuse（reuse）＝再利用する
- 段落 10：worker processes（worker process）＝ワーカープロセス(リクエストを処理する作業用のプロセス)
- 段落 11：depend on（depend on）＝〜に依存する
- 段落 11：declares（declare）＝宣言する(依存関係などを指定する)
- 段落 12：fetch（fetch）＝(データを)取得する

## 問題 2963：Other models（265 語）

- FastAPI 公式ドキュメント（MIT）・Easy・https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/security/get-current-user.md

**Q1**（detail）According to the passage, what can be used as the data for the security requirements?
　本文によると、セキュリティ要件のデータとして何を使えますか。
- A. Database class instances work, but a `str` or `dict` must first be wrapped in a model.　（データベースのクラスインスタンスは使えるが、`str` や `dict` はまずモデルで包む必要がある。）
- B. Only Pydantic models are accepted, although their fields can be chosen freely.　（Pydantic モデルだけが使えるが、そのフィールドは自由に選べる。）
- C. A model must contain a `username` field, while its other fields may vary.　（モデルには `username` フィールドが必要だが、他のフィールドは自由に変えられる。）
- **D. Any data structure that suits the application can represent the user or other security subject.**　（アプリケーションに合うものであれば、どんなデータ構造でもユーザーなどのセキュリティ対象を表現できる。）
- 正解 D（検証モデル D）
- 根拠（段落 3）：But you are not restricted to using some specific data model, class or type.
- 解説：本文は特定のデータモデル・クラス・型に縛られないと述べており、`id` と `email` だけのモデル、`str`、`dict`、データベースのクラスインスタンスなども同じように使えるとしています。「Pydantic モデルだけ」という選択肢は、制限されないという内容に反します。「`username` が必須」という選択肢は、`username` がなくてもよいという段落 4 に反します。「`str` や `dict` はモデルで包む必要がある」という選択肢は、それらも同じように動くという段落 5 に反します。

**Q2**（vocabulary）The word "verbose" in paragraph 8 is closest in meaning to ...
　段落 8 の「verbose」に最も近い意味はどれですか。
- **A. longer and more wordy than it needs to be**
- B. missing the utility functions it needs
- C. slow to run because of extra security checks
- D. too difficult for beginners to follow
- 正解 A（検証モデル A）
- 根拠（段落 8）：This example might seem verbose.
- 解説：「verbose」は「冗長な、必要以上に長い」という意味です。直後の文で、セキュリティ、データモデル、ユーティリティ関数、path operation を同じファイルに混ぜているので長く見えるだけだと説明されており、この意味に合います。「missing the utility functions it needs」は関数が足りない、「slow to run」は遅い、「too difficult for beginners」は難しいという意味で、長く見えるという直後の説明に合いません。

**Q3**（purpose）Why does the author say that the security and dependency injection code is written once?
　著者がセキュリティと依存性注入のコードは一度だけ書かれると述べているのはなぜですか。
- **A. To show that the example's length is acceptable, since many endpoints can share the same code.**　（多くのエンドポイントが同じコードを共有できるので、この例の長さは問題ないと示すため。）
- B. To warn that every endpoint needs its own copy of the security code, which makes files long.　（すべてのエンドポイントに独自のセキュリティコードのコピーが必要で、そのためファイルが長くなると警告するため。）
- C. To explain that complex security rules cannot be kept in a single place.　（複雑なセキュリティルールは一か所にまとめて置けないと説明するため。）
- D. To suggest that the example should be split into a separate file for each data model.　（この例をデータモデルごとに別のファイルへ分割すべきだと提案するため。）
- 正解 A（検証モデル A）
- 根拠（段落 10）：The security and dependency injection stuff is written once.
- 解説：著者は、この例が長く見えるのは複数の要素を同じファイルに入れているからだと述べたうえで、セキュリティと依存性注入のコードは一度書けばよく、何千ものエンドポイントで再利用できると強調しています。つまり長さは欠点にならないと示す意図です。「各エンドポイントにコピーが必要」という選択肢は、一度書けば再利用できるという内容と逆です。「一か所にまとめて置けない」という選択肢は、複雑にしても一か所に書けるという段落 11 に反します。ファイル分割の提案は本文にありません。

### 本文と和訳

### Other models
　訳：その他のモデル

(1) You can now get the current user directly in the path operation functions and deal with the security mechanisms at the Dependency Injection level, using `Depends`.
　訳：これで、path operation 関数の中で現在のユーザーを直接取得でき、`Depends` を使って依存性注入(Dependency Injection)のレベルでセキュリティの仕組みを扱えるようになりました。

(2) And you can use any model or data for the security requirements (in this case, a Pydantic model `User`).
　訳：また、セキュリティ要件には任意のモデルやデータを使えます(この例では Pydantic モデルの `User`)。

(3) But you are not restricted to using some specific data model, class or type.
　訳：しかし、特定のデータモデル、クラス、型に制限されるわけではありません。

(4) Do you want to have an `id` and `email` and not have any `username` in your model? Sure. You can use these same tools.
　訳：モデルに `id` と `email` があり、`username` は持たせたくないですか?問題ありません。同じツールを使えます。

(5) Do you want to just have a `str`? Or just a `dict`? Or a database class model instance directly? It all works the same way.
　訳：単なる `str` だけにしたいですか?それとも `dict` だけ?あるいはデータベースのクラスモデルのインスタンスをそのまま?どれも同じように動作します。

(6) You actually don't have users that log in to your application but robots, bots, or other systems, that have just an access token? Again, it all works the same.
　訳：実はアプリケーションにログインするユーザーはおらず、ロボットやボット、その他のシステムがアクセストークンだけを持っているのですか?この場合も、すべて同じように動作します。

(7) Just use any kind of model, any kind of class, any kind of database that you need for your application. FastAPI has you covered with the dependency injection system.
　訳：アプリケーションに必要なら、どんな種類のモデル、どんな種類のクラス、どんな種類のデータベースでも使えばよいのです。FastAPI の依存性注入システムがそれに対応してくれます。

### Code size
　訳：コードサイズ

(8) This example might seem verbose. Keep in mind that we are mixing security, data models, utility functions and path operations in the same file.
　訳：この例は冗長に見えるかもしれません。ここではセキュリティ、データモデル、ユーティリティ関数、path operation を同じファイルにまとめていることを念頭に置いてください。

(9) But here's the key point.
　訳：しかし、ここが重要なポイントです。

(10) The security and dependency injection stuff is written once.
　訳：セキュリティと依存性注入に関するコードは一度だけ書けば済みます。

(11) And you can make it as complex as you want. And still, have it written only once, in a single place. With all the flexibility.
　訳：好きなだけ複雑にもできます。それでも、書くのは一か所に一度だけです。柔軟性もそのままです。

(12) But you can have thousands of endpoints (path operations) using the same security system.
　訳：そのうえで、同じセキュリティシステムを使うエンドポイント(path operation)を何千個でも持てます。

(13) And all of them (or any portion of them that you want) can take advantage of re-using these dependencies or any other dependencies you create.
　訳：しかも、それらすべて(または好きな一部)が、これらの依存関係や自分で作った他の依存関係を再利用する利点を生かせます。

### 用語集

- 段落 1：deal with（deal with）＝〜を扱う、〜に対処する
- 段落 1：Dependency Injection（dependency injection）＝依存性注入(必要なオブジェクトを外部から渡す設計手法)
- 段落 3：restricted to（be restricted to）＝〜に制限されている
- 段落 5：instance（instance）＝インスタンス(クラスから作られた実体)
- 段落 6：log in（log in）＝ログインする
- 段落 6：access token（access token）＝アクセストークン(認証済みであることを示す文字列)
- 段落 7：has you covered（have someone covered）＝(あなたの必要なものを)カバーしてくれている、面倒を見てくれる
- 段落 8：verbose（verbose）＝冗長な、長たらしい
- 段落 8：Keep in mind（keep in mind）＝覚えておく、念頭に置く
- 段落 8：utility functions（utility function）＝ユーティリティ関数(補助的な汎用関数)
- 段落 12：endpoints（endpoint）＝エンドポイント(APIがリクエストを受け付ける窓口)

## 問題 2918：Custom 404 Page（283 語）

- FastAPI 公式ドキュメント（MIT）・Easy・https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/frontend.md

**Q1**（detail）According to the passage, what does FastAPI do with `check_dir="auto"` when `FASTAPI_ENV` is `development` and the frontend build output directory is missing?
　本文によると、`FASTAPI_ENV` が `development` で、フロントエンドのビルド出力ディレクトリが存在しない場合、`check_dir="auto"` のとき FastAPI はどう動作しますか。
- A. It builds the frontend output directory itself and shows a warning when that build finishes.　（フロントエンドの出力ディレクトリ自体を作成し、そのビルドが終わると警告を表示する。）
- B. It raises an error when the app is created, so the frontend must be built before startup.　（アプリの作成時にエラーを発生させるので、起動前にフロントエンドをビルドしておく必要がある。）
- **C. It shows a warning and continues, so the backend can be started before the frontend is built.**　（警告を表示して処理を続けるので、フロントエンドをビルドする前にバックエンドを起動できる。）
- D. It raises an error only later, when a request is handled, unless the directory has been created by then.　（リクエストが処理されるときになって初めてエラーを発生させ、それまでにディレクトリが作成されていれば発生させない。）
- 正解 C（検証モデル C）
- 根拠（段落 14）：When the `FASTAPI_ENV` environment variable is set to `development`, FastAPI only shows a warning if the frontend build output directory is missing.
- 解説：段落 14 によると、`FASTAPI_ENV` が `development` のとき、ビルド出力ディレクトリがなくても FastAPI は警告を表示するだけで、開発中にフロントエンドより先にバックエンドを起動できます。「アプリの作成時にエラーを発生させる」は段落 15 の development 以外の環境の動作です。「リクエスト処理時にエラーを発生させる」は段落 17 の `check_dir=False` の場合の動作です。ディレクトリを自動作成するという記述は本文にありません。

**Q2**（vocabulary）The word "omit" in paragraph 5 is closest in meaning to ...
　段落 5 の「omit」に最も近い意味はどれですか。
- A. repeat
- B. validate
- C. override
- **D. leave out**
- 正解 D（検証モデル D）
- 根拠（段落 5）：So, you can normally omit the `fallback` argument.
- 解説：`fallback` のデフォルトが `"auto"` で、404.html があれば自動的に使われるため、この引数は通常「省略できる」という文脈です。したがって「omit」は「leave out」に最も近い意味です。「repeat」（繰り返す）・「validate」（検証する）・「override」（上書きする）では、既定値があるので引数を書かなくてよいという文脈になりません。

**Q3**（detail）In `fallback="auto"` mode, what happens for a missing frontend path when the directory contains both `404.html` and `index.html`?
　`fallback="auto"` のとき、ディレクトリに `404.html` と `index.html` の両方がある場合、存在しないフロントエンドのパスに対して何が起こりますか。
- A. `index.html` is returned for browser navigation paths, while `404.html` covers the other missing paths.　（ブラウザのナビゲーションパスには `index.html` が返され、それ以外の存在しないパスには `404.html` が使われる。）
- B. FastAPI raises an error at startup because two possible fallback files exist in the directory.　（ディレクトリに2つのフォールバック候補ファイルがあるため、FastAPI は起動時にエラーを発生させる。）
- **C. The custom error page is returned with a 404 status, and `index.html` is not used.**　（カスタムエラーページが 404 ステータスで返され、`index.html` は使われない。）
- D. `index.html` is returned with a 200 status, since apps with client-side routing expect that behavior.　（クライアントサイドルーティングを使うアプリがそれを期待するため、`index.html` が 200 ステータスで返される。）
- 正解 C（検証モデル C）
- 根拠（段落 8）：If there is a `404.html` file in the frontend directory, missing frontend paths serve that file with status code `404`.
- 解説：段落 8 では、`404.html` がフロントエンドのディレクトリにあれば、存在しないパスに対してそのファイルがステータス 404 で返されると説明されています。`index.html` が使われるのは、段落 9 のとおり、`404.html` がなく `index.html` がある場合(Otherwise)だけです。したがって両方のファイルがあっても `index.html` は使われず、エラーにもなりません。

### 本文と和訳

### Custom 404 Page
　訳：カスタム 404 ページ

(1) You can also serve a static `404.html` page for missing frontend paths.
　訳：存在しないフロントエンドのパスに対して、静的な `404.html` ページを返すこともできます。

(2) That response keeps a status code of `404`.
　訳：そのレスポンスのステータスコードは `404` のままです。

(3) In this case, FastAPI won't serve `index.html` for missing frontend paths. It will return the `404.html` file instead.
　訳：この場合、FastAPI は存在しないフロントエンドのパスに対して `index.html` を返しません。代わりに `404.html` ファイルを返します。

(4) By default, `fallback` has a value of `fallback="auto"`. With this, if a `404.html` file is found, it will be used as the fallback automatically.
　訳：デフォルトでは、`fallback` の値は `fallback="auto"` です。この設定では、`404.html` ファイルが見つかると、それが自動的にフォールバックとして使われます。

(5) So, you can normally omit the `fallback` argument.
　訳：そのため、通常は `fallback` 引数を省略できます。

(6) This is useful with frontend tools that generate static HTML files for each page, like Astro.
　訳：これは、Astro のように、ページごとに静的な HTML ファイルを生成するフロントエンドツールで便利です。

### Fallback Auto
　訳：Fallback Auto

(7) By default, `app.frontend()` uses `fallback="auto"`.
　訳：デフォルトでは、`app.frontend()` は `fallback="auto"` を使います。

(8) If there is a `404.html` file in the frontend directory, missing frontend paths serve that file with status code `404`.
　訳：フロントエンドのディレクトリに `404.html` ファイルがある場合、存在しないフロントエンドのパスに対してそのファイルがステータスコード `404` で返されます。

(9) Otherwise, if there is an `index.html` file, missing browser navigation paths serve `index.html`, which is what many frontend apps with client-side routing expect.
　訳：そうでなく、`index.html` ファイルがある場合は、存在しないブラウザのナビゲーションパスに対して `index.html` が返されます。これは、クライアントサイドルーティングを使う多くのフロントエンドアプリが期待する動作です。

(10) So, in most cases you can use `app.frontend("/", directory="dist")` without specifying the `fallback` argument.
　訳：したがって、ほとんどの場合、`fallback` 引数を指定せずに `app.frontend("/", directory="dist")` を使えます。

### Disable Fallback
　訳：フォールバックを無効にする

(11) If you don't want to serve a fallback file for missing frontend paths, use `fallback=None`.
　訳：存在しないフロントエンドのパスに対してフォールバックファイルを返したくない場合は、`fallback=None` を使います。

(12) Then missing frontend paths return the normal `404`.
　訳：すると、存在しないフロントエンドのパスに対しては通常の `404` が返されます。

### Check Directory
　訳：ディレクトリの確認

(13) By default, `app.frontend()` uses `check_dir="auto"`.
　訳：デフォルトでは、`app.frontend()` は `check_dir="auto"` を使います。

(14) When the `FASTAPI_ENV` environment variable is set to `development`, FastAPI only shows a warning if the frontend build output directory is missing. The `fastapi dev` command sets this environment variable for you if it is not already set. This lets you start the backend before building or starting the frontend during development.
　訳：環境変数 `FASTAPI_ENV` が `development` に設定されている場合、フロントエンドのビルド出力ディレクトリが存在しなくても、FastAPI は警告を表示するだけです。`fastapi dev` コマンドは、この環境変数がまだ設定されていなければ自動的に設定します。これにより、開発中にフロントエンドをビルドしたり起動したりする前にバックエンドを起動できます。

(15) In any other environment, FastAPI raises an error when the app is created. This helps catch configuration errors early before deploying an app without its frontend files.
　訳：それ以外の環境では、アプリが作成されるときに FastAPI がエラーを発生させます。これにより、フロントエンドのファイルがないままアプリをデプロイしてしまう前に、設定ミスを早期に見つけられます。

(16) You can also set `check_dir=True` to always check the directory when the app is created.
　訳：`check_dir=True` を設定して、アプリの作成時に常にディレクトリを確認させることもできます。

(17) With `check_dir=False`, FastAPI will not check the directory when the app is created. If the configured directory is still missing when a request is handled, FastAPI will raise an error then.
　訳：`check_dir=False` の場合、FastAPI はアプリの作成時にディレクトリを確認しません。リクエストが処理される時点でも設定したディレクトリが存在しなければ、その時点で FastAPI がエラーを発生させます。

### 用語集

- 段落 1：serve（serve）＝(ファイルやページを)配信する、返す
- 段落 1：static（static）＝静的な(内容が動的に変わらない)
- 段落 1：missing（missing）＝存在しない、見つからない
- 段落 4：By default（by default）＝デフォルトでは、何も指定しなければ
- 段落 4：fallback（fallback）＝目的のものがない場合に代わりに使うもの
- 段落 5：omit（omit）＝省略する
- 段落 6：generate（generate）＝生成する
- 段落 9：Otherwise（otherwise）＝そうでなければ
- 段落 9：client-side routing（client-side routing）＝クライアントサイドルーティング(ブラウザ側でURLに応じて画面を切り替える仕組み)
- 段落 10：specifying（specify）＝指定する
- 段落 14：build output（build output）＝ビルドの出力結果(生成されたファイル群)
- 段落 15：raises（raise）＝(エラーや例外を)発生させる
- 段落 15：configuration（configuration）＝設定
- 段落 15：deploying（deploy）＝デプロイする、本番環境に展開する
- 段落 17：handled（handle）＝処理される

## 問題 2883：`APIRouter`（214 語）

- FastAPI 公式ドキュメント（MIT）・Easy・https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/bigger-applications.md

**Q1**（main_idea）Why does the passage introduce `APIRouter` for the users module?
　この文章では、なぜ users モジュールに `APIRouter` を導入しているのですか。
- **A. To keep the user-related path operations apart from other code while staying in the same application**　（ユーザー関連のパスオペレーションを他のコードから切り離しつつ、同じアプリケーションの一部として保つため）
- B. To replace the `FastAPI` class with a simpler class that supports fewer options　（`FastAPI` クラスを、サポートするオプションがより少ない単純なクラスに置き換えるため）
- C. To turn the users module into an independent web API that runs separately from the main app　（users モジュールを、メインアプリとは別に動作する独立した Web API にするため）
- D. To move the user-related dependencies into a different Python Package from the rest of the code　（ユーザー関連の依存関係を、他のコードとは別の Python パッケージに移すため）
- 正解 A（検証モデル A）
- 根拠（段落 3）：But it's still part of the same FastAPI application/web API (it's part of the same "Python Package").
- 解説：段落 2 と 3 で、ユーザー関連のパスオペレーションを整理のために分離しつつも、同じ FastAPI アプリケーション(同じ Python パッケージ)の一部であると述べています。独立した Web API にする、別パッケージにする、という選択肢は「同じアプリケーション/パッケージの一部」という記述と矛盾します。`APIRouter` は「ミニ `FastAPI`」クラスでありオプションは同じようにサポートされるので、機能が少ない置き換えというのも誤りです。

**Q2**（detail）According to the passage, what is true about `APIRouter`?
　この文章によると、`APIRouter` について正しいものはどれですか。
- A. It must be named `router`, since the example relies on that exact variable name.　（例でその変数名が使われているため、`router` という名前にしなければならない。）
- **B. It supports the same options as the `FastAPI` class, such as `parameters`, `responses` and `tags`.**　（`parameters`、`responses`、`tags` など、`FastAPI` クラスと同じオプションをサポートしている。）
- C. It supports only a subset of the `FastAPI` options, leaving out `dependencies` and `tags`.　（`FastAPI` のオプションの一部しかサポートしておらず、`dependencies` や `tags` は使えない。）
- D. It has to be created inside the main `FastAPI` app before its path operations can be declared.　（パスオペレーションを宣言する前に、メインの `FastAPI` アプリ内で作成する必要がある。）
- 正解 B（検証モデル B）
- 根拠（段落 9）：All the same options are supported.
- 解説：段落 8〜10 で、`APIRouter` は「ミニ `FastAPI`」クラスであり、`parameters`、`responses`、`dependencies`、`tags` など同じオプションがすべてサポートされると述べています。一部しか使えないという選択肢は矛盾します。段落 11 では変数名は好きに付けてよいとあり、必ず `router` という名前にする必要はありません。また、先に `APIRouter` を作り、後でメインアプリに含める流れなので、アプリ内で作成するという選択肢も誤りです。

**Q3**（vocabulary）The word "invented" in paragraph 16 is closest in meaning to ...
　段落 16 の「invented」に最も近い意味はどれですか。
- **A. made up for the demonstration**
- B. copied from another project
- C. automatically generated by the framework
- D. officially required by FastAPI
- 正解 A（検証モデル A）
- 根拠（段落 16）：We are using an invented header to simplify this example.
- 解説：「invented header」は例を単純にするために作った架空のヘッダーのことで、「made up for the demonstration」が最も近い意味です。続く文で実際のケースでは統合されたセキュリティ用ユーティリティを使う方がよいと述べられており、公式に必須のものではありません。

### 本文と和訳

### `APIRouter`
　訳：`APIRouter`

(1) Let's say the file dedicated to handling just users is the submodule at `/app/routers/users.py`.
　訳：ユーザーの処理だけを担当するファイルが、`/app/routers/users.py` にあるサブモジュールだとしましょう。

(2) You want to have the path operations related to your users separated from the rest of the code, to keep it organized.
　訳：ユーザーに関連するパスオペレーションを、コードの他の部分から分離して、整理された状態に保ちたいとします。

(3) But it's still part of the same FastAPI application/web API (it's part of the same "Python Package").
　訳：しかし、それでも同じ FastAPI アプリケーション/Web API の一部です(同じ「Python パッケージ」の一部です)。

(4) You can create the path operations for that module using `APIRouter`.
　訳：そのモジュールのパスオペレーションは、`APIRouter` を使って作成できます。

### Import `APIRouter`
　訳：`APIRouter` をインポートする

(5) You import it and create an "instance" the same way you would with the class `FastAPI`.
　訳：`FastAPI` クラスの場合と同じ方法で、これをインポートして「インスタンス」を作成します。

### Path operations with `APIRouter`
　訳：`APIRouter` を使ったパスオペレーション

(6) And then you use it to declare your path operations.
　訳：そして、それを使ってパスオペレーションを宣言します。

(7) Use it the same way you would use the `FastAPI` class.
　訳：`FastAPI` クラスを使うときと同じように使います。

(8) You can think of `APIRouter` as a "mini `FastAPI`" class.
　訳：`APIRouter` は「ミニ `FastAPI`」クラスと考えることができます。

(9) All the same options are supported.
　訳：同じオプションがすべてサポートされています。

(10) All the same `parameters`, `responses`, `dependencies`, `tags`, etc.
　訳：`parameters`、`responses`、`dependencies`、`tags` など、すべて同じです。

(11) In this example, the variable is called `router`, but you can name it however you want.
　訳：この例では変数名を `router` としていますが、好きな名前を付けられます。

(12) We are going to include this `APIRouter` in the main `FastAPI` app, but first, let's check the dependencies and another `APIRouter`.
　訳：この `APIRouter` はメインの `FastAPI` アプリに組み込みますが、その前に、依存関係と別の `APIRouter` を確認しましょう。

### Dependencies
　訳：依存関係

(13) We see that we are going to need some dependencies used in several places of the application.
　訳：アプリケーションの複数の場所で使われる依存関係がいくつか必要になることがわかります。

(14) So we put them in their own `dependencies` module (`app/dependencies.py`).
　訳：そこで、それらを専用の `dependencies` モジュール(`app/dependencies.py`)に置きます。

(15) We will now use a simple dependency to read a custom `X-Token` header.
　訳：ここでは、カスタムの `X-Token` ヘッダーを読み取る簡単な依存関係を使います。

(16) We are using an invented header to simplify this example.
　訳：この例を単純にするために、架空のヘッダーを使っています。

(17) But in real cases you will get better results using the integrated Security utilities.
　訳：しかし、実際のケースでは、組み込みのセキュリティ用ユーティリティを使う方がよい結果が得られます。

### 用語集

- 段落 1：dedicated to（dedicated to）＝〜専用の、〜のために充てられた
- 段落 1：submodule（submodule）＝サブモジュール(パッケージ内の下位モジュール)
- 段落 2：related to（related to）＝〜に関連した
- 段落 2：separated from（separate from）＝〜から切り離された、分離された
- 段落 3：application（application）＝アプリケーション
- 段落 5：instance（instance）＝インスタンス(クラスから作られた実体)
- 段落 6：declare（declare）＝宣言する、定義する
- 段落 8：think of（think of）＝〜を…と見なす、考える
- 段落 9：supported（support）＝サポートされている、対応している
- 段落 12：include（include）＝(ルーターなどを)組み込む、取り込む
- 段落 13：dependencies（dependency）＝依存関係(FastAPIでは共通処理として注入される部品)
- 段落 16：invented（invented）＝作り上げた、架空の
- 段落 16：simplify（simplify）＝単純にする、簡単にする
- 段落 17：integrated（integrated）＝組み込みの、統合された
- 段落 17：utilities（utility）＝ユーティリティ(補助的な機能・道具)

## 問題 2932：Documentation（235 語）

- FastAPI 公式ドキュメント（MIT）・Easy・https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/path-params.md

**Q1**（detail）According to paragraph 11, why must the path for `/users/me` be declared before the path for `/users/{user_id}`?
　段落 11 によると、なぜ `/users/me` のパスを `/users/{user_id}` のパスより前に宣言しなければならないのですか。
- A. Pydantic rejects a string such as 'me' for a path parameter unless the fixed route is registered first.　（固定ルートを先に登録しない限り、Pydantic はパスパラメータとして 'me' のような文字列を拒否する。）
- B. The documentation lists routes alphabetically, so the fixed route has to come first to appear in Swagger UI.　（ドキュメントはルートをアルファベット順に並べるため、Swagger UI に表示させるには固定ルートを先に置く必要がある。）
- C. Routes are tried from the last one declared, so the parameterized route would otherwise never be reached.　（ルートは最後に宣言されたものから順に試されるため、そうしないとパラメータ付きのルートには到達しなくなる。）
- **D. Routes are checked sequentially, so the parameterized route would otherwise capture requests for the fixed path.**　（ルートは順番に確認されるため、そうしないとパラメータ付きのルートが固定パスへのリクエストを受け取ってしまう。）
- 正解 D（検証モデル D）
- 根拠（段落 11）：Because path operations are evaluated in order, you need to make sure that the path for `/users/me` is declared before the one for `/users/{user_id}`.
- 解説：段落 11 によると、パスオペレーションは宣言された順に評価されます。そのため `/users/{user_id}` を先に宣言すると、`/users/me` のリクエストもそちらにマッチしてしまいます(段落 12)。「最後に宣言されたものから試される」は順序が逆で誤りです。Pydantic が 'me' を拒否するという記述や、アルファベット順に並ぶという記述は本文にありません。

**Q2**（vocabulary）The phrase "under the hood" in paragraph 5 is closest in meaning to ...
　段落 5 の「under the hood」に最も近い意味はどれですか。
- A. at the start of every request
- **B. internally, without the user seeing it**
- C. manually, with extra configuration
- D. more slowly than other approaches
- 正解 B（検証モデル B）
- 根拠（段落 5）：All the data validation is performed under the hood by Pydantic, so you get all the benefits from it.
- 解説：「under the hood」は「内部で、裏側で」という意味です。データ検証は開発者が意識しないところで Pydantic が行っている、という文脈に合います。手動での設定や速度の遅さについては本文で述べられていません。

**Q3**（inference）What can be inferred about a second path operation declared with exactly the same path as an earlier one?
　先に宣言されたものとまったく同じパスで 2 つ目のパスオペレーションを宣言した場合について、何が推測できますか。
- A. It would be merged with the earlier one, so both run for each matching request.　（先に宣言されたものと統合され、一致するリクエストごとに両方が実行される。）
- B. It would handle requests whenever the earlier one fails to validate its parameters.　（先に宣言されたものがパラメータの検証に失敗したときは、そのリクエストを処理する。）
- **C. It would never handle requests, because the earlier declaration already matches them first.**　（先に宣言されたものがすでに先にマッチするため、そのリクエストを処理することは決してない。）
- D. It would replace the earlier one, because later declarations override earlier ones.　（後の宣言は先の宣言を上書きするため、先のものを置き換える。）
- 正解 C（検証モデル C）
- 根拠（段落 14）：The first one will always be used since the path matches first.
- 解説：段落 13〜14 では、パスオペレーションを再定義することはできず、最初のものがパスに先にマッチするため常にそれが使われると述べています。したがって同じパスの後の宣言は実行されません。「上書きする」は逆で、「統合される」や「検証失敗時に使われる」という記述も本文にありません。

### 本文と和訳

### Documentation
　訳：ドキュメント

(1) Again, just with that same Python type declaration, FastAPI gives you automatic, interactive documentation (integrating Swagger UI).
　訳：ここでも、同じ Python の型宣言だけで、FastAPI は(Swagger UI を組み込んだ)自動的でインタラクティブなドキュメントを提供します。

(2) In that documentation, you can see that the path parameter is declared to be an integer.
　訳：そのドキュメントでは、パスパラメータが整数として宣言されていることが分かります。

### Standards-based benefits, alternative documentation
　訳：標準に基づくメリットと、もう一つのドキュメント

(3) And because the generated schema is from the OpenAPI standard, there are many compatible tools.
　訳：また、生成されるスキーマは OpenAPI 標準に従っているため、互換性のあるツールが数多くあります。

(4) Because of this, FastAPI itself provides an alternative API documentation (using ReDoc). Other compatible tools include code generation tools for many languages.
　訳：このため、FastAPI 自体も(ReDoc を使った)もう一つの API ドキュメントを提供しています。ほかの互換性のあるツールには、さまざまな言語向けのコード生成ツールもあります。

### Pydantic
　訳：Pydantic

(5) All the data validation is performed under the hood by Pydantic, so you get all the benefits from it. And you know you are in good hands.
　訳：データ検証はすべて内部で Pydantic によって実行されるので、そのメリットをすべて享受できます。安心して任せられます。

(6) You can use the same type declarations with `str`, `float`, `bool` and many other complex data types.
　訳：同じ型宣言は `str`、`float`、`bool` や、他の多くの複雑なデータ型でも使えます。

(7) Several of these are explored in the next chapters of the tutorial.
　訳：これらのいくつかについては、チュートリアルの次の章以降で扱います。

### Order matters
　訳：順序が重要

(8) When creating path operations, you can find situations where you have a fixed path.
　訳：パスオペレーションを作成するとき、固定のパスを持つ場面に出会うことがあります。

(9) Like `/users/me`, let's say that it's to get data about the current user.
　訳：たとえば `/users/me` があり、これは現在のユーザーに関するデータを取得するためのものだとします。

(10) And then you can also have a path `/users/{user_id}` to get data about a specific user by some user ID.
　訳：そしてさらに、ユーザー ID を指定して特定のユーザーのデータを取得するための `/users/{user_id}` というパスもあるかもしれません。

(11) Because path operations are evaluated in order, you need to make sure that the path for `/users/me` is declared before the one for `/users/{user_id}`.
　訳：パスオペレーションは順番に評価されるため、`/users/me` のパスを `/users/{user_id}` のパスより前に宣言するようにしてください。

(12) Otherwise, the path for `/users/{user_id}` would match also for `/users/me`, "thinking" that it's receiving a parameter `user_id` with a value of `"me"`.
　訳：そうしないと、`/users/{user_id}` のパスが `/users/me` にもマッチしてしまい、値が `"me"` であるパラメータ `user_id` を受け取っていると「判断」してしまいます。

(13) Similarly, you cannot redefine a path operation.
　訳：同様に、パスオペレーションを再定義することはできません。

(14) The first one will always be used since the path matches first.
　訳：パスが先にマッチするため、最初に宣言されたものが常に使われます。

### 用語集

- 段落 1：interactive（interactive）＝対話的な、実際に操作して試せる
- 段落 1：integrating（integrate）＝組み込む、統合する
- 段落 2：declared（declare）＝宣言される、型などを明示的に指定される
- 段落 3：schema（schema）＝スキーマ(データや API の構造を記述した定義)
- 段落 3：compatible（compatible）＝互換性のある、一緒に使える
- 段落 5：validation（validation）＝検証、バリデーション
- 段落 5：under the hood（under the hood）＝内部で、裏側で
- 段落 5：in good hands（in good hands）＝信頼できる者に任されて、安心できて
- 段落 8：fixed（fixed）＝固定の、変化しない
- 段落 9：let's say（let's say）＝たとえば〜だとしよう
- 段落 11：evaluated（evaluate）＝評価される、順に調べられる
- 段落 12：Otherwise（otherwise）＝そうしないと、さもなければ
- 段落 13：redefine（redefine）＝再定義する

## 問題 2912：JSON Compatible Encoder（204 語）

- FastAPI 公式ドキュメント（MIT）・Easy・https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/encoder.md

**Q1**（main_idea）What is the main purpose of `jsonable_encoder` described in this passage?
　この文章で説明されている `jsonable_encoder` の主な目的は何ですか。
- **A. It turns objects such as Pydantic models into data made only of JSON-friendly types.**　（Pydantic モデルのようなオブジェクトを、JSON と相性のよい型だけのデータに変換する。）
- B. It converts a `dict` into a Pydantic model so the data can be validated again.　（`dict` を Pydantic モデルに変換し、データを再び検証できるようにする。）
- C. It turns a Pydantic model into one long JSON string ready to be written to disk.　（Pydantic モデルを、ディスクに書き込める1本の長いJSON文字列に変換する。）
- D. It checks whether a database accepts `datetime` objects before the data is saved.　（データを保存する前に、データベースが `datetime` オブジェクトを受け付けるかを確認する。）
- 正解 A（検証モデル A）
- 根拠（段落 9）：It receives an object, like a Pydantic model, and returns a JSON compatible version.
- 解説：段落 9 によると、`jsonable_encoder` は Pydantic モデルなどを受け取り、JSON 互換のバージョンを返します。長い JSON 文字列を返すわけではない(段落 12)ので、その選択肢は誤りです。データベースの確認や `dict` から Pydantic モデルへの逆変換は述べられていません。

**Q2**（detail）According to the passage, what does `jsonable_encoder` return?
　この文章によると、`jsonable_encoder` は何を返しますか。
- A. It returns a single large string that holds the data in JSON format.　（JSON 形式のデータを保持する1つの大きな文字列を返す。）
- B. It returns a `dict` in which only the top-level values are compatible with JSON.　（最上位の値だけが JSON と互換性のある `dict` を返す。）
- **C. It returns a Python `dict` or similar structure whose values all work with JSON.**　（値がすべて JSON で扱える、Python の `dict` などのデータ構造を返す。）
- D. It returns a Pydantic model whose `datetime` fields are stored as ISO strings.　（`datetime` フィールドが ISO 文字列として保存された Pydantic モデルを返す。）
- 正解 C（検証モデル C）
- 根拠（段落 12）：It returns a Python standard data structure (e.g. a `dict`) with values and sub-values that are all compatible with JSON.
- 解説：段落 12 に、値と下位の値がすべて JSON と互換性のある Python 標準のデータ構造(例: `dict`)を返すとあります。大きな `str` を返すわけではないと明記されています。最上位の値だけという選択肢は「sub-values」も互換という記述に反し、Pydantic モデルを返すという選択肢は、モデルが `dict` に変換されるという内容に反します。

**Q3**（purpose）Why does the author introduce the database `fake_db` in paragraph 4?
　著者はなぜ段落 4 でデータベース `fake_db` を紹介していますか。
- **A. to show a case where data must be converted before it can be stored**　（データを保存する前に変換が必要になる場面を示すため）
- B. to explain why Python cannot use the `json.dumps()` function　（Python が `json.dumps()` 関数を使えない理由を説明するため）
- C. to show that a database only works with Pydantic models　（データベースが Pydantic モデルでしか動作しないことを示すため）
- D. to warn that `datetime` objects are not supported by FastAPI　（`datetime` オブジェクトが FastAPI でサポートされないと警告するため）
- 正解 A（検証モデル A）
- 根拠（段落 4）：Let's imagine that you have a database `fake_db` that only receives JSON compatible data.
- 解説：`fake_db` は JSON 互換のデータしか受け取らないという仮定の例で、保存前にデータ変換が必要になる場面を示しています。データベースは Pydantic モデルではなく `dict` を受け取るので、Pydantic モデル限定という選択肢は逆です。`datetime` が FastAPI で非対応という記述はなく、`json.dumps()` は結果を扱える関数として触れられています。

### 本文と和訳

### JSON Compatible Encoder
　訳：JSON互換エンコーダー

(1) There are some cases where you might need to convert a data type (like a Pydantic model) to something compatible with JSON (like a `dict`, `list`, etc).
　訳：データ型(Pydantic モデルなど)を、JSON と互換性のあるもの(`dict` や `list` など)に変換する必要がある場合があります。

(2) For example, if you need to store it in a database.
　訳：たとえば、それをデータベースに保存する必要がある場合です。

(3) For that, FastAPI provides a `jsonable_encoder()` function.
　訳：そのために、FastAPI は `jsonable_encoder()` 関数を提供しています。

### Using the `jsonable_encoder`
　訳：`jsonable_encoder` の使い方

(4) Let's imagine that you have a database `fake_db` that only receives JSON compatible data.
　訳：JSON互換のデータしか受け取らないデータベース `fake_db` があるとしましょう。

(5) For example, it doesn't receive `datetime` objects, as those are not compatible with JSON.
　訳：たとえば、`datetime` オブジェクトは JSON と互換性がないため、受け取りません。

(6) So, a `datetime` object would have to be converted to a `str` containing the data in ISO format.
　訳：そのため、`datetime` オブジェクトは、ISO 形式のデータを含む `str` に変換する必要があります。

(7) The same way, this database wouldn't receive a Pydantic model (an object with attributes), only a `dict`.
　訳：同様に、このデータベースは Pydantic モデル(属性を持つオブジェクト)を受け取らず、`dict` だけを受け取ります。

(8) You can use `jsonable_encoder` for that.
　訳：そのために `jsonable_encoder` を使えます。

(9) It receives an object, like a Pydantic model, and returns a JSON compatible version.
　訳：これは Pydantic モデルのようなオブジェクトを受け取り、JSON互換のバージョンを返します。

(10) In this example, it would convert the Pydantic model to a `dict`, and the `datetime` to a `str`.
　訳：この例では、Pydantic モデルを `dict` に、`datetime` を `str` に変換します。

(11) The result of calling it is something that can be encoded with the Python standard `json.dumps()`.
　訳：これを呼び出した結果は、Python 標準の `json.dumps()` でエンコードできるものです。

(12) It doesn't return a large `str` containing the data in JSON format (as a string). It returns a Python standard data structure (e.g. a `dict`) with values and sub-values that are all compatible with JSON.
　訳：JSON 形式のデータを含む大きな `str`(文字列として)を返すわけではありません。すべての値と下位の値が JSON と互換性のある、Python 標準のデータ構造(例: `dict`)を返します。

(13) `jsonable_encoder` is actually used by FastAPI internally to convert data. But it is useful in many other scenarios.
　訳：`jsonable_encoder` は実は FastAPI が内部的にデータ変換のために使っています。しかし、他の多くの場面でも便利です。

### 用語集

- 段落 1：convert（convert）＝変換する
- 段落 1：compatible with（compatible with）＝〜と互換性のある、〜で扱える
- 段落 3：provides（provide）＝提供する
- 段落 4：Let's imagine（let's imagine）＝〜だと想像してみよう、〜と仮定しよう
- 段落 6：containing（contain）＝〜を含む
- 段落 7：attributes（attribute）＝属性(オブジェクトが持つ値)
- 段落 11：encoded（encode）＝エンコードされる、符号化される
- 段落 12：standard（standard）＝標準の
- 段落 12：sub-values（sub-value）＝下位の値、入れ子になった値
- 段落 13：actually（actually）＝実は、実際には
- 段落 13：internally（internally）＝内部的に
- 段落 13：scenarios（scenario）＝場面、シナリオ

## 問題 2973：Update the dependencies（232 語）

- FastAPI 公式ドキュメント（MIT）・Easy・https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/security/simple-oauth2.md

**Q1**（detail）Why does the author include the `WWW-Authenticate` header in the response?
　著者はなぜレスポンスに `WWW-Authenticate` ヘッダーを含めているのですか。
- **A. It aligns the response with the standard, although the endpoint would run without it.**　（レスポンスを標準に合わせるためのもので、なくてもエンドポイントは動作する。）
- B. It tells the interactive docs which user is active, so the Authorize button can work.　（どのユーザーが有効かをインタラクティブドキュメントに伝え、Authorize ボタンを機能させる。）
- C. It lets the endpoint verify the password, so authentication fails when the header is missing.　（エンドポイントがパスワードを検証できるようにするためのもので、ヘッダーがないと認証に失敗する。）
- D. It is required for bearer tokens, and leaving it out makes the endpoint return a 401 error.　（ベアラートークンに必須で、省略するとエンドポイントが 401 エラーを返す。）
- 正解 A（検証モデル A）
- 根拠（段落 10）：But it's provided here to be compliant with the specifications.
- 解説：段落 9 で、このヘッダーは省略しても動作すると述べられ、段落 10 で仕様に準拠するために提供されていると説明されています。したがって「標準に合わせるためで、なくても動く」が正解です。「ヘッダーがないと認証に失敗する」や「省略すると 401 エラーになる」は、省略しても動くという記述と矛盾します。インタラクティブドキュメントの Authorize ボタンのためという説明も本文にはありません。

**Q2**（detail）How does `get_current_active_user` relate to `get_current_user`?
　`get_current_active_user` は `get_current_user` とどのような関係にありますか。
- A. It replaces the basic user dependency and skips checking whether the user exists.　（基本のユーザー依存関係を置き換え、ユーザーが存在するかの確認を省略する。）
- B. It returns inactive users normally, and the endpoint decides later whether to reject them.　（無効なユーザーも通常どおり返し、拒否するかどうかは後でエンドポイントが決める。）
- C. It is used inside the basic user dependency, which then checks whether the user is active.　（基本のユーザー依存関係の内部で使われ、その依存関係がユーザーが有効かどうかを確認する。）
- **D. It builds on the basic user dependency and also rejects users who are inactive.**　（基本のユーザー依存関係を土台にして、さらに無効なユーザーを拒否する。）
- 正解 D（検証モデル D）
- 根拠（段落 3）：So, we create an additional dependency `get_current_active_user` that in turn uses `get_current_user` as a dependency.
- 解説：段落 3 によると、`get_current_active_user` は `get_current_user` を依存関係として使い、段落 4 で、どちらもユーザーが存在しない場合や無効な場合は HTTP エラーを返すとあります。つまり基本の依存関係の上に「有効であること」のチェックを加えたものです。使う側と使われる側を逆にした選択肢、無効ユーザーをそのまま返すという選択肢、存在確認を省略するという選択肢は本文と矛盾します。

**Q3**（vocabulary）The phrase "supposed to" in paragraph 7 is closest in meaning to ...
　段落 7 の「supposed to」に最も近い意味はどれですか。
- A. unlikely to
- B. able to
- **C. expected to**
- D. permitted to
- 正解 C（検証モデル C）
- 根拠（段落 7）：is supposed to also return a `WWW-Authenticate` header
- 解説：「is supposed to」は仕様上そうすることになっている、という意味で、「expected to」(〜することが期待されている)が最も近いです。「permitted to」は許可されているだけで、義務や期待のニュアンスがありません。「unlikely to」（〜しそうにない）は逆の意味で、「able to」（〜できる）も能力を言うだけなので、仕様上そうすることになっているという意味ではありません。

### 本文と和訳

### Update the dependencies
　訳：依存関係を更新する

(1) Now we are going to update our dependencies.
　訳：それでは、依存関係を更新していきます。

(2) We want to get the `current_user` only if this user is active.
　訳：`current_user` は、そのユーザーが有効(アクティブ)な場合にのみ取得したいと考えています。

(3) So, we create an additional dependency `get_current_active_user` that in turn uses `get_current_user` as a dependency.
　訳：そこで、追加の依存関係 `get_current_active_user` を作成します。これは順に `get_current_user` を依存関係として使います。

(4) Both of these dependencies will just return an HTTP error if the user doesn't exist, or is inactive.
　訳：これら2つの依存関係はどちらも、ユーザーが存在しない場合や無効な場合に、単に HTTP エラーを返します。

(5) So, in our endpoint, we will only get a user if the user exists, was correctly authenticated, and is active.
　訳：したがって、エンドポイントでは、ユーザーが存在し、正しく認証され、かつ有効である場合にのみユーザーを取得できます。

(6) The additional header `WWW-Authenticate` with value `Bearer` we are returning here is also part of the spec.
　訳：ここで返している、値が `Bearer` の追加ヘッダー `WWW-Authenticate` も仕様の一部です。

(7) Any HTTP (error) status code 401 "UNAUTHORIZED" is supposed to also return a `WWW-Authenticate` header.
　訳：HTTP ステータスコード 401 「UNAUTHORIZED」(エラー)は、`WWW-Authenticate` ヘッダーも返すことになっています。

(8) In the case of bearer tokens (our case), the value of that header should be `Bearer`.
　訳：ベアラートークン(今回のケース)の場合、そのヘッダーの値は `Bearer` にするべきです。

(9) You can actually skip that extra header and it would still work.
　訳：実は、この追加ヘッダーを省略しても動作します。

(10) But it's provided here to be compliant with the specifications.
　訳：しかし、仕様に準拠するためにここで提供しています。

(11) Also, there might be tools that expect and use it (now or in the future) and that might be useful for you or your users, now or in the future.
　訳：また、それを期待して利用するツールが(今でも将来でも)存在するかもしれず、それがあなたやあなたのユーザーにとって、今でも将来でも役に立つかもしれません。

(12) That's the benefit of standards...
　訳：それが標準のメリットです...

### See it in action
　訳：実際に動かしてみる

(13) Open the interactive docs: http://127.0.0.1:8000/docs.
　訳：インタラクティブドキュメントを開きます: http://127.0.0.1:8000/docs

### Authenticate
　訳：認証する

(14) Click the "Authorize" button.
　訳：「Authorize」ボタンをクリックします。

(15) User: `johndoe`
　訳：ユーザー: `johndoe`

(16) Password: `secret`
　訳：パスワード: `secret`

### Get your own user data
　訳：自分のユーザーデータを取得する

(17) Now use the operation `GET` with the path `/users/me`.
　訳：次に、パス `/users/me` に対して `GET` オペレーションを使います。

(18) You will get your user's data, like:
　訳：次のような、自分のユーザーデータが取得できます。

```
{
  "username": "johndoe",
  "email": "johndoe@example.com",
  "full_name": "John Doe",
  "disabled": false,
  "hashed_password": "fakehashedsecret"
}
```

(19) If you click the lock icon and logout, and then try the same operation again, you will get an HTTP 401 error of:
　訳：ロックアイコンをクリックしてログアウトし、そのあと同じオペレーションをもう一度試すと、次のような HTTP 401 エラーが返されます。

```
{
  "detail": "Not authenticated"
}
```

### 用語集

- 段落 3：additional（additional）＝追加の
- 段落 3：in turn（in turn）＝その結果として次に、順に(連鎖して)
- 段落 4：inactive（inactive）＝無効な、アクティブでない
- 段落 5：endpoint（endpoint）＝エンドポイント(APIのアクセス先)
- 段落 5：authenticated（authenticate）＝認証された
- 段落 6：spec（spec）＝仕様(書)
- 段落 7：supposed to（be supposed to）＝〜することになっている、〜するはずである
- 段落 8：In the case of（in the case of）＝〜の場合には
- 段落 8：bearer tokens（bearer token）＝ベアラートークン(持っている人に権限を与える認証トークン)
- 段落 9：skip（skip）＝省略する、飛ばす
- 段落 10：compliant with（compliant with）＝〜に準拠した、〜に従った
- 段落 10：specifications（specification）＝仕様(書)、規格
- 段落 12：standards（standard）＝標準、規格

## 問題 2962：Get Current User（236 語）

- FastAPI 公式ドキュメント（MIT）・Easy・https://github.com/fastapi/fastapi/blob/master/docs/en/docs/tutorial/security/get-current-user.md

**Q1**（main_idea）What is the main purpose of this section?
　このセクションの主な目的は何ですか。
- A. To show how to validate a token string with a new Pydantic model inside the path operation.　（パスオペレーション内で、新しいPydanticモデルを使ってトークン文字列を検証する方法を示すこと。）
- B. To explain how request bodies and dependencies are both declared with Pydantic models in FastAPI.　（FastAPIでリクエストボディと依存関係の両方がPydanticモデルで宣言されることを説明すること。）
- C. To show how the dependency injection system can be replaced by Pydantic models for request bodies.　（依存性注入システムを、リクエストボディ用のPydanticモデルで置き換えられることを示すこと。）
- **D. To show how the security system can supply a user object, not just a token.**　（セキュリティシステムが、トークンだけでなくユーザーオブジェクトを提供できるようにする方法を示すこと。）
- 正解 D（検証モデル D）
- 根拠（段落 3）：Let's make it give us the current user.
- 解説：冒頭で、前章ではパスオペレーション関数に `str` のトークンしか渡されず有用ではなかったと述べ、現在のユーザーを渡すようにしようと言っています。そのため、トークンだけでなくユーザーオブジェクトを提供することが主目的です。依存性注入を置き換えるという内容や、パスオペレーション内でトークンを検証するという内容は書かれていません。ボディと依存関係の両方にPydanticを使う話は補足的に触れられているだけで、主題ではありません。

**Q2**（detail）According to the passage, what does the (fake) utility function used by `get_current_user` do?
　本文によると、`get_current_user` が使う(偽の)ユーティリティ関数は何をしますか。
- A. It checks the token against a database and returns a boolean result.　（トークンをデータベースと照合し、真偽値の結果を返す。）
- B. It reads the user from the request body and hands back the token string.　（リクエストボディからユーザーを読み取り、トークン文字列を返す。）
- C. It builds a new token from a `User` model passed in by the path operation.　（パスオペレーションから渡された `User` モデルから、新しいトークンを作る。）
- **D. It turns the received token string into an instance of the Pydantic user model.**　（受け取ったトークン文字列を、PydanticのUserモデルのインスタンスに変換する。）
- 正解 D（検証モデル D）
- 根拠（段落 10）：returns our Pydantic `User` model
- 解説：段落 10 によると、(偽の)ユーティリティ関数は `str` のトークンを受け取り、PydanticのUserモデルを返します。つまりトークンからユーザーモデルへの変換です。データベース照合や真偽値を返すという記述はありません。トークンを作る方向は逆です。リクエストボディからユーザーを読むという記述もありません。

**Q3**（vocabulary）The word "restricted" in paragraph 17 is closest in meaning to ...
　段落 17 の「restricted」に最も近い意味はどれですか。
- A. required
- B. encouraged
- **C. limited**
- D. protected
- 正解 C（検証モデル C）
- 根拠（段落 17）：We are not restricted to having only one dependency that can return that type of data.
- 解説：「not restricted to having only one dependency」は「依存関係を1つだけ持つことに限定されない」という意味で、restricted は「制限されている」にあたります。したがって limited が最も近い意味です。「required」（求められる）・「encouraged」（勧められる）・「protected」（守られる）では、依存を 1 つしか持てないわけではないという文の意味になりません。

### 本文と和訳

### Get Current User
　訳：現在のユーザーを取得する

(1) In the previous chapter the security system (which is based on the dependency injection system) was giving the path operation function a `token` as a `str`.
　訳：前の章では、(依存性注入システムに基づいている)セキュリティシステムが、パスオペレーション関数に `str` 型の `token` を渡していました。

(2) But that is still not that useful.
　訳：しかし、それではまだあまり役に立ちません。

(3) Let's make it give us the current user.
　訳：現在のユーザーを渡してくれるようにしましょう。

### Create a user model
　訳：ユーザーモデルを作成する

(4) First, let's create a Pydantic user model.
　訳：まず、Pydanticのユーザーモデルを作成しましょう。

(5) The same way we use Pydantic to declare bodies, we can use it anywhere else.
　訳：ボディを宣言するのにPydanticを使うのと同じように、それ以外の場所でも使うことができます。

### Create a `get_current_user` dependency
　訳：`get_current_user` 依存関係を作成する

(6) Let's create a dependency `get_current_user`.
　訳：依存関係 `get_current_user` を作成しましょう。

(7) Remember that dependencies can have sub-dependencies?
　訳：依存関係はサブ依存関係を持てることを覚えていますか?

(8) `get_current_user` will have a dependency with the same `oauth2_scheme` we created before.
　訳：`get_current_user` は、先ほど作成したのと同じ `oauth2_scheme` への依存関係を持ちます。

(9) The same as we were doing before in the path operation directly, our new dependency `get_current_user` will receive a `token` as a `str` from the sub-dependency `oauth2_scheme`.
　訳：以前パスオペレーションで直接行っていたのと同様に、新しい依存関係 `get_current_user` は、サブ依存関係 `oauth2_scheme` から `str` 型の `token` を受け取ります。

### Get the user
　訳：ユーザーを取得する

(10) `get_current_user` will use a (fake) utility function we created, that takes a token as a `str` and returns our Pydantic `User` model.
　訳：`get_current_user` は、私たちが作成した(偽の)ユーティリティ関数を使います。この関数は `str` のトークンを受け取り、Pydanticの `User` モデルを返します。

### Inject the current user
　訳：現在のユーザーを注入する

(11) So now we can use the same `Depends` with our `get_current_user` in the path operation.
　訳：これで、パスオペレーションの中で、`get_current_user` を指定した同じ `Depends` を使えるようになりました。

(12) Notice that we declare the type of `current_user` as the Pydantic model `User`.
　訳：`current_user` の型を、Pydanticモデルの `User` として宣言している点に注目してください。

(13) This will help us inside of the function with all the completion and type checks.
　訳：これにより、関数の内部でコード補完や型チェックのすべてが役立ちます。

(14) You might remember that request bodies are also declared with Pydantic models.
　訳：リクエストボディもPydanticモデルで宣言することを覚えているかもしれません。

(15) Here FastAPI won't get confused because you are using `Depends`.
　訳：ここでは `Depends` を使っているので、FastAPIが混乱することはありません。

(16) The way this dependency system is designed allows us to have different dependencies (different "dependables") that all return a `User` model.
　訳：この依存関係システムの設計により、すべて `User` モデルを返す、さまざまな依存関係(さまざまな「dependables」)を持つことができます。

(17) We are not restricted to having only one dependency that can return that type of data.
　訳：そのタイプのデータを返せる依存関係を1つだけ持つことに限定されるわけではありません。

### 用語集

- 段落 1：dependency injection（dependency injection）＝依存性注入(必要なオブジェクトを外部から渡す設計手法)
- 段落 1：path operation（path operation）＝パスオペレーション(URLパスとHTTPメソッドに対応する処理関数)
- 段落 5：declare（declare）＝宣言する、定義する
- 段落 7：sub-dependencies（sub-dependency）＝サブ依存関係(ある依存関係がさらに使う別の依存関係)
- 段落 10：fake（fake）＝偽の、ダミーの
- 段落 10：utility function（utility function）＝ユーティリティ関数、補助的な関数
- 段落 13：completion（completion）＝(エディタの)コード補完
- 段落 15：confused（confused）＝混乱した、区別がつかなくなった
- 段落 16：dependables（dependable）＝依存される側のもの(依存関係として使える対象)
- 段落 17：restricted（restrict）＝制限されている

## 問題 3657：Restart the application automatically（202 語）

- Node.js 公式ドキュメント（MIT）・Easy・https://github.com/nodejs/learn/blob/main/pages/command-line/run-nodejs-scripts-from-the-command-line.md

**Q1**（detail）According to the passage, what does the `--watch` flag do?
　本文によると、`--watch` フラグは何をしますか。
- A. It reruns the `test` script each time the `package.json` file is modified.　（`package.json` ファイルが変更されるたびに、`test` スクリプトを再実行する。）
- **B. It makes Node.js relaunch the program whenever a source file is modified.**　（ソースファイルが変更されるたびに、Node.js がプログラムを再起動する。）
- C. It appends extra arguments to the script that is defined in `package.json`.　（`package.json` に定義されたスクリプトに追加の引数を付け足す。）
- D. It reloads the browser page whenever a stylesheet used by the app is edited.　（アプリが使うスタイルシートが編集されるたびに、ブラウザのページを再読み込みする。）
- 正解 B（検証モデル B）
- 根拠（段落 1）：there is a built-in option to automatically restart the application when a file changes
- 解説：段落 1 で、`--watch` フラグはファイルが変更されたときにアプリケーションを自動的に再起動する組み込みオプションだと説明されています。`test` スクリプトの再実行やブラウザの再読み込みは述べられていません。引数を付け足すのは `--` の構文の説明で、`--watch` の機能ではありません。

**Q2**（vocabulary）The word "append" in paragraph 7 is closest in meaning to ...
　段落 7 の「append」に最も近い意味はどれですか。
- A. replace with
- B. check against
- **C. add to the end**
- D. put in front of
- 正解 C（検証モデル C）
- 根拠（段落 7）：append `--port 8080` to the command execution
- 解説：「append `--port 8080` to the command execution」は、`node app.js` のあとに `--port 8080` を付け足して `node app.js --port 8080` と同じになる、という意味です。したがって「add to the end」が最も近い意味です。「replace with」は置き換え、「check against」は照合、「put in front of」は前に付ける意味で、コマンドの後ろに付け足すという内容に合いません。

**Q3**（inference）What can be inferred about running `node --run start -- --watch`?
　`node --run start -- --watch` を実行した場合について、何が推測できますか。
- A. The `start` script would run once, and then Node.js would watch `package.json` for changes.　（`start` スクリプトが一度実行され、そのあと Node.js が `package.json` の変更を監視する。）
- B. Node.js would refuse to run the command because `--run` cannot be combined with other flags.　（`--run` は他のフラグと組み合わせられないため、Node.js はそのコマンドの実行を拒否する。）
- **C. The flag is handed to the `start` script, and Node.js does not treat it as its own option.**　（そのフラグは `start` スクリプトに渡され、Node.js は自身のオプションとして扱わない。）
- D. Node.js would restart the application whenever `app.js` changes, just as it does with `node --watch app.js`.　（`node --watch app.js` の場合と同じように、`app.js` が変更されるたびに Node.js がアプリケーションを再起動する。）
- 正解 C（検証モデル C）
- 根拠（段落 8）：Arguments passed after `--` are forwarded to the script and are not interpreted as Node.js CLI flags.
- 解説：段落 8 の注意書きによると、`--` の後ろに置いた引数はスクリプトにそのまま渡され、Node.js の CLI フラグとしては解釈されません。そのため `node --run start -- --watch` と書いても、`--watch` は `start` スクリプトへ渡されるだけで、自動再起動は有効になりません。「`app.js` が変更されるたびに再起動する」は、まさに本文が否定している動作です。コマンドの実行拒否や `package.json` の監視については、本文に書かれていません。

### 本文と和訳

### Restart the application automatically
　訳：アプリケーションを自動的に再起動する

(1) As of Node.js v16, there is a built-in option to automatically restart the application when a file changes. This is useful for development purposes. To use this feature, you need to pass the `--watch` flag to Node.js.
　訳：Node.js v16 以降、ファイルが変更されたときにアプリケーションを自動的に再起動する組み込みオプションがあります。これは開発用途に便利です。この機能を使うには、Node.js に `--watch` フラグを渡す必要があります。

```
node --watch app.js
```

(2) So when you change the file, the application will restart automatically. Read the `--watch` flag documentation.
　訳：こうすると、ファイルを変更したときにアプリケーションが自動的に再起動されます。`--watch` フラグのドキュメントを参照してください。

### Run a task with Node.js
　訳：Node.js でタスクを実行する

(3) Node.js provides a built-in task runner that allows you to execute specific commands defined in your `package.json` file. This can be particularly useful for automating repetitive tasks such as running tests, building your project, or linting your code.
　訳：Node.js には組み込みのタスクランナーがあり、`package.json` ファイルに定義した特定のコマンドを実行できます。これは、テストの実行、プロジェクトのビルド、コードの lint といった繰り返しの作業を自動化するのに特に便利です。

### Using the `--run` flag
　訳：`--run` フラグを使う

(4) The `--run` flag allows you to run a specified command from the `scripts` section of your `package.json` file. For example, if you have the following `package.json`:
　訳：`--run` フラグを使うと、`package.json` ファイルの `scripts` セクションから指定したコマンドを実行できます。たとえば、次のような `package.json` があるとします。

```
{
  "type": "module",
  "scripts": {
    "start": "node app.js",
    "test": "node --test"
  }
}
```

(5) You can run the `test` script using the `--run` flag:
　訳：`--run` フラグを使って `test` スクリプトを実行できます。

```
node --run test
```

### Passing arguments to the command
　訳：コマンドに引数を渡す

(6) You can use the syntax `-- --another-argument` to pass arguments to the underlying script. For example, if you want to pass a `--port` argument to the `start` script:
　訳：`-- --another-argument` という構文を使うと、その背後にあるスクリプトに引数を渡せます。たとえば、`start` スクリプトに `--port` 引数を渡したい場合は次のようにします。

```
node --run start -- --port 8080
```

(7) This will run the `start` script and append `--port 8080` to the command execution, making it equivalent to running `node app.js --port 8080`.
　訳：これは `start` スクリプトを実行し、コマンドの実行に `--port 8080` を付け足します。つまり `node app.js --port 8080` を実行するのと同等になります。

(8) > Note: Arguments passed after `--` are forwarded to the script and are not interpreted as Node.js CLI flags. For example, `--watch` would not behave like `node --watch app.js` when passed this way.
　訳：注意: `--` の後ろに渡した引数はスクリプトにそのまま渡され、Node.js の CLI フラグとしては解釈されません。たとえば、この方法で渡した場合、`--watch` は `node --watch app.js` のようには動作しません。

### 用語集

- 段落 1：As of（as of）＝〜の時点で、〜以降
- 段落 1：built-in（built-in）＝組み込みの、標準で備わっている
- 段落 3：execute（execute）＝(コマンドなどを)実行する
- 段落 3：particularly（particularly）＝特に、とりわけ
- 段落 3：repetitive（repetitive）＝繰り返しの多い、反復的な
- 段落 3：such as（such as）＝たとえば〜のような
- 段落 3：linting（lint）＝リンターでコードを静的に検査すること
- 段落 6：underlying（underlying）＝背後にある、基になっている
- 段落 7：append（append）＝末尾に追加する
- 段落 7：equivalent（equivalent）＝同等の、同じ結果になる
- 段落 8：forwarded（forward）＝(そのまま)転送される、渡される
- 段落 8：interpreted（interpret）＝解釈される、解釈して扱われる

## 問題 3656：Run Node.js scripts from the command line（237 語）

- Node.js 公式ドキュメント（MIT）・Easy・https://github.com/nodejs/learn/blob/main/pages/command-line/run-nodejs-scripts-from-the-command-line.md

**Q1**（detail）Why does the passage recommend `#!/usr/bin/env node` over `#!/usr/bin/node`?
　なぜ本文は `#!/usr/bin/node` よりも `#!/usr/bin/env node` を勧めているのですか。
- A. It makes the OS give the script executable permission whenever the file is saved to a folder.　（ファイルがフォルダに保存されるたびに、OSがスクリプトに実行権限を与える。）
- B. It makes the OS install Node.js automatically when the script is run on a system that lacks it.　（Node.js がないシステムでスクリプトを実行すると、OSが自動的に Node.js をインストールする。）
- **C. It makes the OS locate the interpreter through `env`, so the script does not depend on where `node` is installed.**　（`env` を通じてOSにインタープリタを探させるので、スクリプトは `node` のインストール場所に依存しない。）
- D. It makes the OS search only the bin folder for `node`, which every operating system provides.　（OSは bin フォルダだけで `node` を探すが、これはどのOSにも備わっている。）
- 正解 C（検証モデル C）
- 根拠（段落 4）：Not all operating systems have `node` in the bin folder, but all should have `env`.
- 解説：段落 4 によると、すべてのOSが bin フォルダに `node` を持つわけではないが、`env` はどこにもあるはずなので、`env` 経由で node を指定すると場所に依存しなくなります。bin フォルダだけを探すという選択肢は、まさにその問題点を述べており誤りです。自動インストールや実行権限の自動付与は本文に書かれていません。

**Q2**（detail）According to the passage, what is required to use a shebang line in a script file?
　本文によると、スクリプトファイルでシバン行を使うために必要なことは何ですか。
- A. It must be run once with `node app.js` before the shebang takes effect.　（シバンが有効になる前に、一度 `node app.js` で実行する必要がある。）
- B. It must be renamed so that the extension is no longer `.js`.　（拡張子が `.js` でなくなるように名前を変更する必要がある。）
- C. It must be placed in the same folder as the globally installed `node` command.　（グローバルにインストールされた `node` コマンドと同じフォルダに置く必要がある。）
- **D. It must be given executable permission, for example with `chmod u+x app.js`.**　（たとえば `chmod u+x app.js` で実行権限を与える必要がある。）
- 正解 D（検証モデル D）
- 根拠（段落 5）：To use a shebang, your file should have executable permission.
- 解説：段落 5 では、シバンを使うにはファイルに実行権限が必要だと述べ、`chmod u+x app.js` を例に挙げています。同じフォルダに置く、拡張子を変える、先に一度実行するといった条件は本文にありません。

**Q3**（vocabulary）The word "explicitly" in paragraph 3 is closest in meaning to ...
　段落 3 の「explicitly」に最も近い意味はどれですか。
- **A. in a clear and direct way**
- B. for a second time
- C. in a hidden way
- D. as a visual display
- 正解 A（検証モデル C）
- 根拠（段落 3）：Above, you are explicitly telling the shell to run your script with `node`.
- 解説：「explicitly telling the shell to run your script with `node`」は、シェルに node で実行するよう直接はっきりと指示している状況です。そのため「explicitly」は「明示的に」の意味で、「in a clear and direct way」が正解です。「for a second time」（もう一度）・「in a hidden way」（隠れて）・「as a visual display」（目に見える形で）は、シェルに直接はっきり伝えるという文脈に合いません。

### 本文と和訳

### Run Node.js scripts from the command line
　訳：コマンドラインから Node.js スクリプトを実行する

(1) The usual way to run a Node.js program is to run the globally available `node` command (once you install Node.js) and pass the name of the file you want to execute.
　訳：Node.js プログラムを実行する通常の方法は、(Node.js をインストールしたら)グローバルに使える `node` コマンドを実行し、実行したいファイルの名前を渡すことです。

(2) If your main Node.js application file is `app.js`, you can call it by typing:
　訳：メインの Node.js アプリケーションファイルが `app.js` であれば、次のように入力して呼び出せます。

```
node app.js
```

(3) Above, you are explicitly telling the shell to run your script with `node`. You can also embed this information into your JavaScript file with a "shebang" line. The "shebang" is the first line in the file, and tells the OS which interpreter to use for running the script. Below is the first line of JavaScript:
　訳：上の例では、`node` でスクリプトを実行するようシェルに明示的に指示しています。「シバン」行を使って、この情報を JavaScript ファイルに埋め込むこともできます。「シバン」はファイルの最初の行で、スクリプトの実行にどのインタープリタを使うかをOSに伝えます。以下は JavaScript の最初の行です。

```
#!/usr/bin/node
```

(4) Above, we are explicitly giving the absolute path of interpreter. Not all operating systems have `node` in the bin folder, but all should have `env`. You can tell the OS to run `env` with node as parameter:
　訳：上の例では、インタープリタの絶対パスを明示的に指定しています。すべてのOSが bin フォルダに `node` を持っているわけではありませんが、すべてのOSに `env` はあるはずです。node を引数にして `env` を実行するようOSに指示できます。

```
#!/usr/bin/env node

// your javascript code
```

(5) To use a shebang, your file should have executable permission. You can give `app.js` the executable permission by running:
　訳：シバンを使うには、ファイルに実行権限が必要です。次のコマンドを実行すると、`app.js` に実行権限を与えられます。

```
chmod u+x app.js
```

(6) While running the command, make sure you are in the same directory which contains the `app.js` file.
　訳：このコマンドを実行するときは、`app.js` ファイルがあるのと同じディレクトリにいることを確認してください。

### Pass string as argument to `node` instead of file path
　訳：ファイルパスの代わりに文字列を `node` の引数として渡す

(7) To execute a string as argument you can use `-e`, `--eval "script"`. Evaluate the following argument as JavaScript. The modules which are predefined in the REPL can also be used in script.
　訳：文字列を引数として実行するには、`-e`、`--eval "script"` を使えます。続く引数を JavaScript として評価します。REPL にあらかじめ定義されているモジュールも、スクリプト内で使えます。

(8) On Windows, using cmd.exe a single quote will not work correctly because it only recognizes double `"` for quoting. In Powershell or Git bash, both `'` and `"` are usable.
　訳：Windows の cmd.exe では、二重引用符 `"` しか引用符として認識しないため、単一引用符は正しく動作しません。Powershell や Git bash では、`'` と `"` のどちらも使えます。

```
node -e "console.log(123)"
```

### 用語集

- 段落 1：globally available（globally available）＝システム全体でどこからでも使える
- 段落 1：execute（execute）＝(プログラムを)実行する
- 段落 3：explicitly（explicitly）＝明示的に、はっきりと
- 段落 3：embed（embed）＝埋め込む
- 段落 3：shebang（shebang）＝シバン(スクリプト先頭の #! で始まる行)
- 段落 3：interpreter（interpreter）＝インタープリタ(スクリプトを解釈して実行するプログラム)
- 段落 4：absolute path（absolute path）＝絶対パス
- 段落 5：executable permission（executable permission）＝実行権限
- 段落 7：predefined（predefined）＝あらかじめ定義された
- 段落 8：recognizes（recognize）＝(構文として)認識する、解釈する
- 段落 8：quoting（quote）＝引用符で囲むこと

## 問題 3731：Running TypeScript Natively（235 語）

- Node.js 公式ドキュメント（MIT）・Easy・https://github.com/nodejs/learn/blob/main/pages/typescript/run-natively.md

**Q1**（main_idea）What is the main point of this passage?
　この文章の主旨は何ですか。
- A. Node.js checks TypeScript types while running files and turns enums into JavaScript code automatically.　（Node.js はファイルの実行中に TypeScript の型をチェックし、enum を自動的に JavaScript コードへ変換する。）
- **B. Node.js can run TypeScript files by removing type syntax, but it has some limits.**　（Node.js は型の構文を取り除くことで TypeScript ファイルを実行できるが、いくつかの制限がある。）
- C. The `--experimental-strip-types` flag is required to run TypeScript in all versions of Node.js.　（`--experimental-strip-types` フラグは、すべてのバージョンの Node.js で TypeScript を実行するために必要である。）
- D. Node.js requires a transpilation step before it can execute TypeScript files that use type annotations.　（型注釈を使う TypeScript ファイルを実行する前に、Node.js ではトランスパイルの手順が必要になる。）
- 正解 B（検証モデル B）
- 根拠（段落 2）：Node.js runs TypeScript through a lightweight process called type stripping.
- 解説：この文章は、Node.js が type stripping によって型構文を取り除き、TypeScript を直接実行できることを説明しています。また、型チェックをしないことや enum などは扱えないことといった制限にも触れています。「型チェックをしながら enum を自動変換する」は、Node.js は型チェックをせず enum も type stripping だけでは扱えないという内容に反します。「トランスパイルの手順が必要」は、冒頭の「トランスパイル不要」という説明と矛盾します。フラグが必要なのは v22.18.0 より前のバージョンだけなので、「すべてのバージョンで必須」も誤りです。

**Q2**（detail）According to the passage, what is true when you use v22.18.0 or later and your code contains only erasable TypeScript syntax?
　この文章によると、v22.18.0 以降を使い、コードが erasable な TypeScript 構文だけを含む場合、何が正しいですか。
- A. The `--experimental-strip-types` flag must be passed, because type stripping is disabled by default.　（type stripping はデフォルトで無効なので、`--experimental-strip-types` フラグを渡す必要がある。）
- **B. Node.js can execute the file without any extra command-line options.**　（Node.js は追加のコマンドラインオプションなしでそのファイルを実行できる。）
- C. Node.js can run the file, but only if it contains no type annotations or interfaces.　（Node.js はそのファイルを実行できるが、型注釈やインターフェースを含まない場合に限られる。）
- D. Node.js runs the file only after `tsc` has reported no type errors.　（Node.js は、`tsc` が型エラーを報告しなかった場合にのみそのファイルを実行する。）
- 正解 B（検証モデル B）
- 根拠（段落 3）：you can execute TypeScript code without any flags
- 解説：段落 3 によると、v22.18.0 以降で、ソースコードが erasable な TypeScript 構文だけを含む場合は、フラグなしで実行できます。フラグが必要なのは v22.18.0 より前のバージョンです。Node.js は実行時に型チェックをしないので、`tsc` の結果を待つという選択肢も誤りです。型注釈やインターフェースは取り除ける構文の例として挙げられているため、それらを含まない場合に限るという選択肢も文章に反します。

**Q3**（vocabulary）The word "erasable" in paragraph 2 is closest in meaning to ...
　段落 2 の「erasable」に最も近い意味はどれですか。
- A. possible to share with other modules
- B. possible to convert into equivalent JavaScript code
- C. possible to check for type errors before execution
- **D. possible to remove without affecting the JavaScript that runs**
- 正解 D（検証モデル D）
- 根拠（段落 2）：It removes erasable TypeScript syntax, such as type annotations and interfaces, then runs the remaining JavaScript.
- 解説：「erasable」は「消去できる」という意味です。文脈では、型注釈やインターフェースのように、取り除いても残りの JavaScript がそのまま実行できる構文を指します。段落 10 にも、実行時の JavaScript を変えずに削除できる構文という説明があります。ほかの選択肢はモジュールの間の共有・同じ意味の JavaScript への変換・実行前の型チェックの意味です。段落 11 のとおり、JavaScript への変換が要る構文は type stripping では扱えないので、変換できることは erasable の意味ではありません。

### 本文と和訳

### Running TypeScript Natively
　訳：TypeScript をネイティブに実行する

(1) You can write code that's valid TypeScript directly in Node.js without the need to transpile it first.
　訳：有効な TypeScript であるコードを、事前にトランスパイルしなくても Node.js 上で直接実行できます。

(2) Node.js runs TypeScript through a lightweight process called type stripping. It removes erasable TypeScript syntax, such as type annotations and interfaces, then runs the remaining JavaScript.
　訳：Node.js は type stripping と呼ばれる軽量な処理を通じて TypeScript を実行します。型注釈やインターフェースのような erasable な TypeScript 構文を取り除き、残った JavaScript を実行します。

(3) If you are using v22.18.0 or later and your source code contains only erasable TypeScript syntax, you can execute TypeScript code without any flags.
　訳：v22.18.0 以降を使っていて、ソースコードに erasable な TypeScript 構文しか含まれていない場合は、フラグなしで TypeScript コードを実行できます。

```
node example.ts
```

(4) If you are using a version less than v22.18.0, you can use the `--experimental-strip-types` flag to run TypeScript files directly in Node.js.
　訳：v22.18.0 より前のバージョンを使っている場合は、`--experimental-strip-types` フラグを使うことで、Node.js 上で TypeScript ファイルを直接実行できます。

```
node --experimental-strip-types example.ts
```

(5) And that's it! You can now run TypeScript code directly in Node.js without the need to transpile it first.
　訳：以上です! これで、トランスパイルしなくても Node.js 上で TypeScript コードを直接実行できます。

(6) Node.js does not type check your code when it runs TypeScript files. Use the TypeScript compiler separately if you want to catch type-related errors:
　訳：Node.js は TypeScript ファイルを実行するとき、コードの型チェックを行いません。型に関するエラーを検出したい場合は、TypeScript コンパイラを別途使用してください。

```
npx tsc --noEmit
```

(7) You can disable it via the `--no-strip-types` flag if needed.
　訳：必要であれば、`--no-strip-types` フラグでこの機能を無効にできます。

```
node --no-strip-types example.ts
```

### Constraints
　訳：制約

(8) The support for TypeScript in Node.js has some constraints to keep in mind.
　訳：Node.js の TypeScript サポートには、覚えておくべきいくつかの制約があります。

(9) You can get more information on the API docs.
　訳：詳しくは API ドキュメントを参照してください。

### Type stripping
　訳：Type stripping

(10) Type stripping only works for TypeScript syntax that can be removed without changing the runtime JavaScript. This includes common type-only syntax such as type annotations, interfaces, type aliases, and `import type`.
　訳：Type stripping は、実行時の JavaScript を変えずに削除できる TypeScript 構文に対してのみ機能します。これには、型注釈、インターフェース、型エイリアス、`import type` といった、型だけを扱う一般的な構文が含まれます。

(11) Syntax that requires JavaScript code generation is not handled by type stripping alone. Examples include `enum`, parameter properties, namespaces with runtime code, and import aliases. Use a runner or a separate transpilation step if your project needs those features.
　訳：JavaScript のコード生成を必要とする構文は、type stripping だけでは扱えません。たとえば、`enum`、パラメータプロパティ、実行時コードを含む名前空間、インポートエイリアスなどです。プロジェクトでこれらの機能が必要な場合は、ランナーか別のトランスパイル手順を使用してください。

### 用語集

- 段落 1：transpile（transpile）＝あるソースコードを別の言語やバージョンのソースコードに変換する
- 段落 2：lightweight（lightweight）＝軽量な、負荷の小さい
- 段落 2：type stripping（type stripping）＝型情報をコードから取り除く処理
- 段落 2：erasable（erasable）＝消去できる、取り除ける
- 段落 2：type annotations（type annotation）＝型注釈
- 段落 3：execute（execute）＝(コードやプログラムを)実行する
- 段落 3：flags（flag）＝コマンドラインのフラグ(オプション)
- 段落 6：type check（type check）＝型の整合性を検査する
- 段落 6：catch（catch）＝(エラーなどを)見つける、検出する
- 段落 7：disable（disable）＝(機能を)無効にする
- 段落 8：constraints（constraint）＝制約、制限
- 段落 8：keep in mind（keep in mind）＝覚えておく、心に留めておく
- 段落 10：runtime（runtime）＝実行時の
- 段落 11：code generation（code generation）＝コード生成
- 段落 11：transpilation（transpilation）＝トランスパイル(ソースコードの変換)

## 問題 3665：The Stack（268 語）

- Node.js 公式ドキュメント（MIT）・Easy・https://github.com/nodejs/learn/blob/main/pages/diagnostics/memory/understanding-and-tuning-memory.md

**Q1**（detail）How does the stack manage memory, according to the passage?
　本文によると、スタックはどのようにメモリを管理しますか。
- A. Its memory is used only for objects that remain alive after the function that created them returns.　（メモリは、作成した関数が戻った後も残り続けるオブジェクトのためだけに使われる。）
- **B. Its memory is handled by pushing and popping frames, with the newest frame removed first.**　（メモリはフレームの追加と取り除きで管理され、最も新しいフレームが最初に取り除かれる。）
- C. Its memory is divided into large regions that each function call can resize freely as needed.　（メモリは大きな領域に分割され、各関数呼び出しが必要に応じて自由にサイズを変更できる。）
- D. Its memory is cleaned up periodically by V8's garbage collector, which removes the oldest frames first.　（メモリはV8のガベージコレクタによって定期的に整理され、最も古いフレームから先に取り除かれる。）
- 正解 B（検証モデル B）
- 根拠（段落 1）：Unlike the heap, which is managed by V8's garbage collector, the stack operates on a Last In, First Out (LIFO) principle.
- 解説：段落 1 と 2 によると、スタックはLIFOの原則で動作し、関数が呼ばれるとフレームが積まれ、戻るとそのフレームが取り除かれます。つまり最新のフレームが最初に取り除かれます。ガベージコレクタが管理するのはヒープであり、スタックではありません。また、スタックは関数の呼び出し情報やローカル変数を保持する領域で、関数の終了後も残るオブジェクトのためのものではありません。大きな領域を自由にサイズ変更するという記述もありません。

**Q2**（detail）Which statement about the stack is supported by paragraph 2?
　段落 2 で裏付けられているスタックについての記述はどれですか。
- A. It is larger than the heap, so it can store more local variables, but it is slower to release memory.　（ヒープより大きいため、より多くのローカル変数を格納できるが、メモリの解放は遅い。）
- B. It is quicker at allocating memory, and V8's garbage collector frees it when recursion gets deep.　（メモリの割り当ては速く、再帰が深くなるとV8のガベージコレクタがそれを解放する。）
- C. It is slower at allocating memory than the heap, but it can grow without limit during deep recursion.　（ヒープよりメモリの割り当ては遅いが、深い再帰の間は制限なく拡大できる。）
- **D. It is quicker at allocating and freeing memory, but its limited size means deep recursion can overflow it.**　（メモリの割り当てと解放は速いが、サイズが限られているため、深い再帰によってオーバーフローすることがある。）
- 正解 D（検証モデル D）
- 根拠（段落 2）：The stack is much smaller in size compared to the heap, but it is faster for memory allocation and deallocation.
- 解説：段落 2 では、スタックはヒープよりずっと小さいが、割り当てと解放が速く、サイズに限りがあるため深い再帰でスタックオーバーフローが起こりうると述べています。ヒープより遅い、制限なく拡大できる、という内容は本文と逆です。ガベージコレクタが管理するのはヒープです。スタックはヒープより小さいので、「大きい」という選択肢も誤りです。

**Q3**（inference）What might it suggest if `heapUsed` steadily grows over time without being released?
　`heapUsed` が解放されないまま時間とともに着実に増え続けている場合、何を示している可能性がありますか。
- **A. A possible memory leak, because the heap keeps growing and is never freed.**　（メモリリークの可能性がある。ヒープが増え続け、解放されないため。）
- B. A stack overflow, because the heap has grown larger than the stack.　（スタックオーバーフローである。ヒープがスタックより大きくなったため。）
- C. A problem with `rss`, because it counts only memory outside the heap.　（`rss` の問題である。`rss` はヒープ外のメモリだけを数えるため。）
- D. Normal behavior, because the heap total always grows while the process runs.　（正常な動作である。プロセスの実行中はヒープの合計が常に増えるため。）
- 正解 A（検証モデル A）
- 根拠（段落 12）：For instance, if `heapUsed` steadily grows without being released, it could indicate a memory leak in your application.
- 解説：段落 12 によると、`heapUsed` が解放されないまま着実に増え続ける場合は、メモリリークの可能性を示します。スタックオーバーフローは深い再帰などで起こるもので、ヒープの増加とは関係がありません。ヒープの合計が常に増えるのが正常とは述べられていません。また `rss` はヒープを含むプロセス全体のメモリであり、ヒープ外だけではありません。

### 本文と和訳

### The Stack
　訳：スタック

(1) In addition to the heap, V8 also uses the stack for memory management. The stack is a region of memory used to store local variables and function call information. Unlike the heap, which is managed by V8's garbage collector, the stack operates on a Last In, First Out (LIFO) principle.
　訳：V8はヒープに加えて、メモリ管理にスタックも使用します。スタックは、ローカル変数や関数呼び出しの情報を格納するために使われるメモリ領域です。V8のガベージコレクタによって管理されるヒープとは異なり、スタックは後入れ先出し(LIFO)の原則で動作します。

(2) Whenever a function is called, a new frame is pushed onto the stack. When the function returns, its frame is popped off. The stack is much smaller in size compared to the heap, but it is faster for memory allocation and deallocation. However, the stack has a limited size, and excessive use of memory (such as with deep recursion) can result in a stack overflow.
　訳：関数が呼び出されるたびに、新しいフレームがスタックに積まれます。関数が戻ると、そのフレームは取り除かれます。スタックはヒープに比べてサイズがはるかに小さいですが、メモリの割り当てと解放は高速です。ただし、スタックのサイズには限りがあり、(深い再帰などによる)過度のメモリ使用はスタックオーバーフローを引き起こすことがあります。

### Monitoring Memory Usage
　訳：メモリ使用量の監視

(3) Before tuning memory usage, it's important to understand how much memory your application is consuming. Node.js and V8 provide several tools for monitoring memory usage.
　訳：メモリ使用量をチューニングする前に、アプリケーションがどれだけメモリを消費しているかを理解することが重要です。Node.jsとV8には、メモリ使用量を監視するためのツールがいくつか用意されています。

### Using `process.memoryUsage()`
　訳：`process.memoryUsage()` の使用

(4) The `process.memoryUsage()` method provides insights into how much memory your Node.js process is using. It returns an object with details like:
　訳：`process.memoryUsage()` メソッドを使うと、Node.jsプロセスがどれだけメモリを使用しているかを詳しく把握できます。このメソッドは、次のような詳細情報を持つオブジェクトを返します。

(5) - `rss` (Resident Set Size): The total memory allocated to your process, including heap and other areas.
　訳：`rss`(Resident Set Size):ヒープやその他の領域を含め、プロセスに割り当てられたメモリの合計。

(6) - `heapTotal`: The total memory allocated for the heap.
　訳：`heapTotal`:ヒープに割り当てられたメモリの合計。

(7) - `heapUsed`: The memory currently in use within the heap.
　訳：`heapUsed`:ヒープ内で現在使用されているメモリ。

(8) - `external`: Memory used by external resources like bindings to C++ libraries.
　訳：`external`:C++ライブラリへのバインディングなど、外部リソースによって使用されるメモリ。

(9) - `arrayBuffers`: Memory allocated to various Buffer-like objects.
　訳：`arrayBuffers`:Bufferに似たさまざまなオブジェクトに割り当てられたメモリ。

(10) Here's how to use `process.memoryUsage()` to monitor memory usage in your application:
　訳：アプリケーションでメモリ使用量を監視するために `process.memoryUsage()` を使う方法は次のとおりです。

```
console.log(process.memoryUsage());
```

(11) The output will show how much memory is being used in each area:
　訳：出力には、各領域でどれだけのメモリが使用されているかが表示されます。

```
{
  "rss": 25837568,
  "heapTotal": 5238784,
  "heapUsed": 3666120,
  "external": 1274076,
  "arrayBuffers": 10515
}
```

(12) By monitoring these values over time, you can identify if memory usage is increasing unexpectedly. For instance, if `heapUsed` steadily grows without being released, it could indicate a memory leak in your application.
　訳：これらの値を時間をかけて監視することで、メモリ使用量が想定外に増えていないかを見つけられます。たとえば、`heapUsed` が解放されないまま着実に増え続ける場合は、アプリケーションにメモリリークがある可能性を示しています。

### 用語集

- 段落 1：heap（heap）＝ヒープ(動的にメモリを確保する領域)
- 段落 1：Unlike（unlike）＝〜とは異なり
- 段落 1：garbage collector（garbage collector）＝ガベージコレクタ(不要になったメモリを自動的に回収する仕組み)
- 段落 1：operates on（operate on）＝(原則)に基づいて動作する
- 段落 2：pushed onto（push onto）＝(スタックの上)に積まれる
- 段落 2：popped off（pop off）＝(スタックから)取り除かれる
- 段落 2：allocation（allocation）＝(メモリの)割り当て
- 段落 2：deallocation（deallocation）＝(メモリの)解放
- 段落 2：excessive（excessive）＝過度の
- 段落 2：recursion（recursion）＝再帰(関数が自分自身を呼び出すこと)
- 段落 2：result in（result in）＝(結果として)〜を引き起こす
- 段落 3：tuning（tune）＝(性能などを)調整する、チューニングする
- 段落 4：insights（insight）＝(状況についての)深い理解、洞察
- 段落 8：bindings（binding）＝バインディング(他言語のライブラリを呼び出すための接続部分)
- 段落 12：steadily（steadily）＝着実に、一定して
- 段落 12：memory leak（memory leak）＝メモリリーク(不要なメモリが解放されずに残ること)

## 問題 5421：Local Disk（301 語）

- DuckDB 公式ドキュメント（MIT）・Easy・https://github.com/duckdb/duckdb-web/blob/main/docs/1.5/guides/performance/environment.md

**Q1**（main_idea）What is the main purpose of this section?
　このセクションの主な目的は何ですか。
- A. It shows how DuckDB's built-in checksums make file system integrity checks unnecessary for Linux and Windows users.　（DuckDBの組み込みチェックサムにより、LinuxとWindowsのユーザーにとってファイルシステムの整合性チェックが不要になる仕組みを示している。）
- **B. It gives guidance on choosing disks and file systems for DuckDB, including care with network storage.**　（DuckDBで使うディスクやファイルシステムの選び方を示し、ネットワークストレージでは注意が必要だと述べている。）
- C. It explains how to move DuckDB databases from local disks to network storage such as AWS EBS or NFS.　（DuckDBのデータベースをローカルディスクからAWS EBSやNFSなどのネットワークストレージへ移行する方法を説明している。）
- D. It compares Linux and Windows file systems to help readers choose the best operating system for DuckDB.　（LinuxとWindowsのファイルシステムを比較し、DuckDBに最適なオペレーティングシステムを選ぶ助けにしている。）
- 正解 B（検証モデル B）
- 根拠（段落 1）：DuckDB's disk-based mode is designed to work best with SSD and NVMe disks.
- 解説：このセクションはディスクの種類、ファイルシステム、ネットワーク接続ディスクでの注意点など、DuckDBを動かす際のストレージに関する推奨事項をまとめています。チェックサムの話は段落 4 で触れられているだけの補足です。LinuxとWindowsのファイルシステムは推奨が書かれていますが、OS選びが目的ではありません。また、ローカルディスクからネットワークストレージへの移行方法は説明されていません。

**Q2**（detail）According to the passage, why can a disk-based DuckDB instance be faster than an in-memory instance?
　本文によると、ディスクベースのDuckDBインスタンスがインメモリのインスタンスより速くなることがあるのはなぜですか。
- A. Its SSD and NVMe disks read data faster than memory when the default settings are kept.　（デフォルト設定のままなら、SSDやNVMeのディスクはメモリよりも速くデータを読み込める。）
- B. Its default configuration leaves the stored data uncompressed, while the in-memory default compresses the data.　（デフォルト設定ではディスクに保存するデータは圧縮されないが、インメモリのデフォルトではデータが圧縮される。）
- C. Its built-in checksums let it skip integrity checks that an in-memory instance has to run.　（組み込みのチェックサムにより、インメモリのインスタンスが実行しなければならない整合性チェックを省略できる。）
- **D. Its default configuration compresses the stored data, while the in-memory default leaves data uncompressed.**　（デフォルト設定ではディスクに保存するデータが圧縮されるが、インメモリのデフォルトではデータは圧縮されない。）
- 正解 D（検証モデル D）
- 根拠（段落 2）：This is because the default settings prescribe compression for disk-based storage but they do turn compression off for in-memory storage.
- 解説：段落 2 によると、ディスクベースではデフォルトで圧縮が行われ、インメモリでは圧縮が無効になっているため、ディスクベースのほうが速くなることがあります。圧縮の有無を逆にした選択肢は本文と矛盾します。チェックサムは破損防止の仕組みであり、インメモリとの速度差の理由としては述べられていません。SSDやNVMeがメモリより速いという記述もありません。

**Q3**（vocabulary）The word "spurious" in paragraph 9 is closest in meaning to ...
　段落 9 の「spurious」に最も近い意味はどれですか。
- A. logged in great detail for debugging
- B. repeated often at regular intervals
- C. fatal and impossible to recover from
- **D. false and not caused by a real problem**
- 正解 D（検証モデル D）
- 根拠（段落 9）：Based on user reports, running read-write workloads on network-attached storage can result in slow and unpredictable performance, as well as spurious errors caused by the underlying file system.
- 解説：「spurious errors」は、データ自体に本当の問題がないのにファイルシステムの影響で発生する、実体のない誤ったエラーを指します。「予測できない性能」と並べて挙げられていることからも、「偽の、不当な」という意味だと分かります。致命的、定期的、詳細にログされる、といった意味は文脈に合いません。

**Q4**（detail）What does the passage recommend for read-write workloads on network-attached storage such as NFS or SMB?
　NFSやSMBなどのネットワーク接続ストレージ上での読み書きワークロードについて、本文は何を勧めていますか。
- **A. Use DuckLake lakehouse format rather than DuckDB's native database format.**　（DuckDBのネイティブなデータベース形式ではなく、DuckLakeレイクハウス形式を使う。）
- B. Move the database to an HDD, which gives the most stable write performance on network drives.　（データベースをHDDに移す。HDDはネットワークドライブ上で最も安定した書き込み性能を出せる。）
- C. Keep the native format and rely on its checksums to prevent the errors from the file system.　（ネイティブ形式のまま、チェックサムに頼ってファイルシステム由来のエラーを防ぐ。）
- D. Switch to the FAT32 file system, which avoids the unpredictable errors seen with NFS and SMB.　（FAT32ファイルシステムに切り替える。FAT32ならNFSやSMBで見られる予測不能なエラーを避けられる。）
- 正解 A（検証モデル A）
- 根拠（段落 9）：Instead of using DuckDB's native database format, consider using the DuckLake lakehouse format.
- 解説：段落 9 は、NASなどでの読み書きワークロードにはネイティブ形式を避け、代わりにDuckLakeレイクハウス形式を検討するよう勧めています。チェックサムはデータ破損を防ぐもので、ファイルシステム由来のエラーの対策として勧められてはいません。HDDは書き込み性能が低いと段落 1 にあり、FAT32は段落 3 で避けるよう勧められています。

### 本文と和訳

### Local Disk
　訳：ローカルディスク

(1) Disk type. DuckDB's disk-based mode is designed to work best with SSD and NVMe disks. While HDDs are supported, they will result in low performance, especially for write operations.
　訳：ディスクの種類。DuckDBのディスクベースモードは、SSDやNVMeディスクで最も良く動作するよう設計されています。HDDもサポートされていますが、特に書き込み操作で性能が低くなります。

(2) Disk-based vs. in-memory storage. Counter-intuitively, using a disk-based DuckDB instance can be faster than an in-memory instance. This is because the default settings prescribe compression for disk-based storage but they do turn compression off for in-memory storage. Read more in the “How to Tune Workloads” page.
　訳：ディスクベースとインメモリのストレージ。直感に反しますが、ディスクベースのDuckDBインスタンスのほうがインメモリのインスタンスより高速になることがあります。これは、デフォルト設定ではディスクベースのストレージには圧縮が指定されている一方、インメモリのストレージでは圧縮がオフになっているためです。詳しくは「How to Tune Workloads」のページを参照してください。

(3) File systems. On Linux, DuckDB performs best with the XFS file system but it also performs well with other file systems such as ext4. On Windows, we recommend using NTFS and avoiding FAT32.
　訳：ファイルシステム。Linuxでは、DuckDBはXFSファイルシステムで最も良い性能を発揮しますが、ext4などの他のファイルシステムでも良好に動作します。Windowsでは、NTFSの使用を推奨し、FAT32は避けることを推奨します。

(4) > DuckDB databases have built-in checksums, so integrity checks from the file system are not required to prevent data corruption.
　訳：DuckDBのデータベースにはチェックサムが組み込まれているため、データ破損を防ぐためにファイルシステムによる整合性チェックは必要ありません。

### Network-Attached Disks
　訳：ネットワーク接続ディスク

(5) Special care needs to be taken when using network-attached disks:
　訳：ネットワーク接続ディスクを使う場合は、特別な注意が必要です。

(6) - If you are writing to disk, it is important that the disk is reliable. As a general rule of thumb, this is true for locally attached disks, and block storage in the cloud.
　訳：ディスクに書き込む場合は、ディスクが信頼できることが重要です。一般的な目安として、これはローカル接続のディスクやクラウドのブロックストレージに当てはまります。

(7) - If your workload is larger than memory and/or fast data loading is important, you need fast disks, preferably SSD or NVMe with a fast connection.
　訳：ワークロードがメモリより大きい場合や、高速なデータロードが重要な場合は、高速なディスクが必要です。高速な接続を備えたSSDまたはNVMeが望ましいです。

(8) Block storage in the cloud. DuckDB runs well on network-backed cloud disks such as AWS EBS for both read-only and read-write workloads.
　訳：クラウドのブロックストレージ。DuckDBは、AWS EBSなどのネットワークベースのクラウドディスク上で、読み取り専用と読み書きの両方のワークロードで問題なく動作します。

(9) Network-attached storage. Network-attached storage can serve DuckDB for read-only workloads. However, it is recommended to avoid using DuckDB's native database format in read-write mode on network-attached storage (NAS). These setups include NFS, network drives such as SMB and Samba. Based on user reports, running read-write workloads on network-attached storage can result in slow and unpredictable performance, as well as spurious errors caused by the underlying file system. Instead of using DuckDB's native database format, consider using the DuckLake lakehouse format.
　訳：ネットワーク接続ストレージ。ネットワーク接続ストレージは、読み取り専用のワークロードであればDuckDBに利用できます。しかし、ネットワーク接続ストレージ(NAS)上で、DuckDBのネイティブなデータベース形式を読み書きモードで使うことは避けるよう推奨されています。こうした構成には、NFSや、SMBおよびSambaなどのネットワークドライブが含まれます。ユーザーからの報告によると、ネットワーク接続ストレージ上で読み書きのワークロードを実行すると、性能が遅く予測不能になるほか、基盤となるファイルシステムに起因する偽のエラーが発生することがあります。DuckDBのネイティブなデータベース形式を使う代わりに、DuckLakeレイクハウス形式の利用を検討してください。

### 用語集

- 段落 1：result in（result in）＝(結果として)〜を引き起こす、〜になる
- 段落 2：Counter-intuitively（counter-intuitively）＝直感に反して
- 段落 2：prescribe（prescribe）＝(設定などが)〜を規定する、定める
- 段落 4：checksums（checksum）＝チェックサム(データの破損を検出するための値)
- 段落 4：integrity（integrity）＝(データの)完全性、整合性
- 段落 4：corruption（corruption）＝(データの)破損
- 段落 6：rule of thumb（rule of thumb）＝経験則、大まかな目安
- 段落 7：workload（workload）＝ワークロード(システムが処理する仕事の量や種類)
- 段落 9：serve（serve）＝(用途に)役立つ、対応できる
- 段落 9：native（native）＝ネイティブの、そのソフトウェア固有の
- 段落 9：spurious（spurious）＝偽の、実際の問題に基づかない
- 段落 9：underlying（underlying）＝基盤となる、根底にある
- 段落 9：Instead of（instead of）＝〜の代わりに
- 段落 9：lakehouse（lakehouse）＝レイクハウス(データレイクとデータウェアハウスを組み合わせたデータ基盤)

## 問題 5427：Profiling（238 語）

- DuckDB 公式ドキュメント（MIT）・Easy・https://github.com/duckdb/duckdb-web/blob/main/docs/1.5/guides/performance/how_to_tune_workloads.md

**Q1**（detail）According to paragraph 3, why can the step times shown by `EXPLAIN ANALYZE` add up to more than the total query time?
　段落 3 によると、`EXPLAIN ANALYZE` が示す各ステップの時間を合計すると、なぜクエリ全体の時間より大きくなることがありますか。
- **A. Work runs in parallel on several threads, so the step timings together can exceed the query's total duration.**　（処理が複数のスレッドで並列に実行されるため、各ステップの時間を合計するとクエリ全体の所要時間を超えることがある。）
- B. Each step is executed twice during profiling, so the step timings together exceed the query's total duration.　（プロファイリング中は各ステップが2回実行されるため、各ステップの時間を合計するとクエリ全体の所要時間を超える。）
- C. The query is not actually run, so the step timings together fall short of the query's total duration.　（クエリが実際には実行されないため、各ステップの時間を合計するとクエリ全体の所要時間に満たない。）
- D. Caching lets threads skip some steps, so the step timings together are lower than the query's total duration.　（キャッシュによってスレッドが一部のステップをスキップするため、各ステップの時間を合計するとクエリ全体の所要時間より小さくなる。）
- 正解 A（検証モデル A）
- 根拠（段落 3）：Note that due to multi-threading, adding up the individual times will be larger than the total query processing time.
- 解説：段落 3 では、マルチスレッドのため、個々の時間を足し合わせると全体の処理時間より大きくなると述べています。したがって「複数のスレッドで並列実行されるため合計が全体を超えうる」が正解です。「各ステップが2回実行される」という記述はなく、「クエリが実行されない」のは `EXPLAIN` であって `EXPLAIN ANALYZE` ではありません。また、合計が全体より小さくなるとも書かれていません。

**Q2**（detail）According to paragraph 8, when are prepared statements most beneficial?
　段落 8 によると、プリペアドステートメントが最も有益なのはどのような場合ですか。
- A. When a short-running query is executed once with a large set of parameter values.　（実行時間の短いクエリを、大量のパラメータ値の組で1回だけ実行するとき。）
- B. When a long-running query is executed over and over with changing parameter values.　（実行時間の長いクエリを、パラメータの値を変えながら何度も繰り返し実行するとき。）
- C. When many short-running queries are executed simultaneously by many concurrent users.　（多数の同時接続ユーザーが、実行時間の短い多数のクエリを同時に実行するとき。）
- **D. When a short-running query is executed over and over with changing parameter values.**　（実行時間の短いクエリを、パラメータの値を変えながら何度も繰り返し実行するとき。）
- 正解 D（検証モデル D）
- 根拠（段落 8）：This is beneficial mostly for repeatedly running small queries (with a runtime of < 100ms) with different sets of parameters.
- 解説：段落 8 では、プリペアドステートメントは、実行時間が100ms未満の小さなクエリを異なるパラメータで繰り返し実行する場合に最も有益だと述べています。実行時間の長いクエリが対象だとは書かれていません。また、1回だけの実行では、準備済みの手順をスキップする利点が生まれません。さらに段落 9 によれば、多数の小さなクエリを同時に実行することは DuckDB の主要な設計目標ではありません。

**Q3**（vocabulary）The word "explodes" in paragraph 7 is closest in meaning to ...
　段落 7 の「explodes」に最も近い意味はどれですか。
- A. is split into many parts
- B. causes the query to crash
- C. decreases sharply
- **D. increases extremely rapidly**
- 正解 D（検証モデル D）
- 根拠（段落 7）：Bad join orders where the cardinality of an operator explodes to billions of tuples should be avoided at all costs.
- 解説：ここでの「explodes」は「爆発的に増える」という意味です。悪い結合順序では演算子のカーディナリティが数十億タプルにまで急増し、性能問題につながるため、避けるべきだと述べられています。「is split into many parts」（分割される）・「causes the query to crash」（クエリを落とす）・「decreases sharply」（急に減る）は、数十億タプルにまで増えるという文脈に合いません。

### 本文と和訳

### Profiling
　訳：プロファイリング

(1) If your queries are not performing as well as expected, it’s worth studying their query plans:
　訳：クエリが期待したほどの性能で動かない場合は、そのクエリプランを調べる価値があります。

(2) - Use `EXPLAIN` to print the physical query plan without running the query.
　訳：`EXPLAIN` を使うと、クエリを実行せずに物理クエリプランを出力できます。

(3) - Use `EXPLAIN ANALYZE` to run and profile the query. This will show the CPU time that each step in the query takes. Note that due to multi-threading, adding up the individual times will be larger than the total query processing time.
　訳：`EXPLAIN ANALYZE` を使うと、クエリを実行してプロファイルを取得できます。これにより、クエリ内の各ステップにかかるCPU時間が表示されます。ただし、マルチスレッド処理のため、個々の時間を合計するとクエリ全体の処理時間より大きくなる点に注意してください。

(4) Query plans can point to the root of performance issues. A few general directions:
　訳：クエリプランは、性能問題の根本原因を示してくれることがあります。一般的な指針をいくつか挙げます。

(5) - Avoid nested loop joins in favor of hash joins.
　訳：ネステッドループ結合は避け、ハッシュ結合を使いましょう。

(6) - A scan that does not include a filter pushdown for a filter condition that is later applied performs unnecessary IO. Try rewriting the query to apply a pushdown.
　訳：後から適用されるフィルタ条件に対してフィルタのプッシュダウンが行われていないスキャンは、不要なIOを発生させます。プッシュダウンが適用されるようにクエリを書き直してみてください。

(7) - Bad join orders where the cardinality of an operator explodes to billions of tuples should be avoided at all costs.
　訳：演算子のカーディナリティが数十億タプルにまで爆発的に増えてしまうような悪い結合順序は、何としてでも避けるべきです。

### Prepared Statements
　訳：プリペアドステートメント

(8) Prepared statements can improve performance when running the same query many times, but with different parameters. When a statement is prepared, it completes several of the initial portions of the query execution process (parsing, planning, etc.) and caches their output. When it is executed, those steps can be skipped, improving performance. This is beneficial mostly for repeatedly running small queries (with a runtime of < 100ms) with different sets of parameters.
　訳：プリペアドステートメントは、同じクエリをパラメータを変えて何度も実行する場合に性能を向上させられます。ステートメントが準備されると、クエリ実行プロセスの最初の複数の部分(パース、プランニングなど)が完了し、その出力がキャッシュされます。実行時にはそれらのステップをスキップできるため、性能が向上します。これは主に、異なるパラメータの組で小さなクエリ(実行時間が100ms未満)を繰り返し実行する場合に効果的です。

(9) Note that it is not a primary design goal for DuckDB to quickly execute many small queries concurrently. Rather, it is optimized for running larger, less frequent queries.
　訳：なお、多数の小さなクエリを同時に素早く実行することは、DuckDB の主要な設計目標ではありません。むしろ、DuckDB は、より大きく、実行頻度の低いクエリを実行するために最適化されています。

### 用語集

- 段落 1：query plans（query plan）＝クエリプラン(クエリをどう実行するかを示した計画)
- 段落 2：physical query plan（physical query plan）＝物理クエリプラン(実際にどの処理で実行するかを示すプラン)
- 段落 3：due to（due to）＝〜のために、〜が原因で
- 段落 3：multi-threading（multi-threading）＝マルチスレッド処理(複数のスレッドで並行して処理すること)
- 段落 3：adding up（add up）＝合計する
- 段落 4：point to（point to）＝〜を示す、〜を指し示す
- 段落 5：nested loop joins（nested loop join）＝ネステッドループ結合(入れ子のループで行う結合方式)
- 段落 5：in favor of（in favor of）＝〜を選んで、〜の方を優先して
- 段落 6：filter pushdown（filter pushdown）＝フィルタのプッシュダウン(フィルタ条件をデータ読み取り側に近い段階で適用すること)
- 段落 7：cardinality（cardinality）＝カーディナリティ(行数・要素数)
- 段落 7：explodes（explode）＝爆発的に増える
- 段落 7：tuples（tuple）＝タプル(データベースの1行分のデータ)
- 段落 7：at all costs（at all costs）＝何としてでも、どんな犠牲を払っても
- 段落 8：Prepared statements（prepared statement）＝プリペアドステートメント(事前に準備しておき、パラメータを変えて繰り返し実行できるSQL文)
- 段落 8：beneficial（beneficial）＝有益な、効果のある
- 段落 9：concurrently（concurrently）＝同時に並行して
- 段落 9：optimized for（optimize for）＝〜に最適化されている

## 問題 5443：What Is an AsOf Join?（205 語）

- DuckDB 公式ドキュメント（MIT）・Easy・https://github.com/duckdb/duckdb-web/blob/main/docs/1.5/guides/sql_features/asof_join.md

**Q1**（main_idea）What is the main purpose of an AsOf join according to the passage?
　この文章によると、AsOf join の主な目的は何ですか。
- A. It speeds up ordinary SQL joins by copying tables into memory first.　（テーブルを先にメモリにコピーすることで、通常のSQL結合を高速化する。）
- B. It removes clock errors from time series data before storing the tables.　（時系列データを保存する前に、そこから時計の誤差を取り除く。）
- C. It replaces every timestamp in a table with the current time.　（テーブル内のすべてのタイムスタンプを現在の時刻に置き換える。）
- **D. It links two ordered datasets whose timestamps do not line up exactly.**　（タイムスタンプが正確には一致しない、順序付けられた2つのデータセットを結び付ける。）
- 正解 D（検証モデル D）
- 根拠（段落 1）：This can make connecting two sets of ordered data challenging.
- 解説：段落 1 では、時系列データは完全にはそろわないことがあり、2つの順序付きデータを結び付けるのが難しいと述べ、AsOf join はその問題を解く道具だと説明している。通常のSQL結合の高速化やメモリへのコピーには触れていない。また、時計の誤差を取り除くのではなく、ずれたデータ同士を結び付けるものである。タイムスタンプを現在時刻に置き換える記述もない。

**Q2**（detail）How does the AsOf join in the example calculate the value of each holding?
　例の AsOf join は、各保有データの価値をどのように計算しますか。
- A. It finds the price with the same timestamp as each holding, or drops the row.　（各保有データと同じタイムスタンプの価格を見つけ、なければその行を除外する。）
- B. It finds the earliest price recorded after each holding's timestamp.　（各保有データのタイムスタンプより後に記録された、最も早い価格を見つける。）
- **C. It finds the latest price recorded at or before each holding's timestamp.**　（各保有データのタイムスタンプと同時かそれ以前に記録された、最新の価格を見つける。）
- D. It finds the average price over all timestamps for each holding's ticker.　（各保有データのティッカーについて、すべてのタイムスタンプにわたる平均価格を見つける。）
- 正解 C（検証モデル C）
- 根拠（段落 8）：by finding the most recent price before the holding's timestamp by using an AsOf Join
- 解説：段落 8 では、保有データのタイムスタンプより前で最も新しい価格を見つけることで、その時点の価値を計算するとある。後の時刻の価格や平均価格を使うわけではない。また、完全に同じタイムスタンプを要求するのでもなく、直前の価格を使う。

**Q3**（vocabulary）The word "cumbersome" in paragraph 4 is closest in meaning to ...
　段落 4 の「cumbersome」に最も近い意味はどれですか。
- A. inexpensive
- B. unnecessary
- C. unreliable
- **D. awkward to use**
- 正解 D（検証モデル D）
- 根拠（段落 4）：which can be cumbersome and slow to implement in standard SQL
- 解説：「cumbersome」は「面倒な、扱いにくい」という意味で、標準SQLで実装するのが面倒で遅いという文脈に合う。「unnecessary」(不要)、「inexpensive」(安価)、「unreliable」(信頼できない)は文脈に合わない。

### 本文と和訳

### What Is an AsOf Join?
　訳：AsOf Join とは?

(1) Time series data is not always perfectly aligned. Clocks may be slightly off, or there may be a delay between cause and effect. This can make connecting two sets of ordered data challenging. AsOf joins are a tool for solving this and other similar problems.
　訳：時系列データは、常に完全にそろっているとは限りません。時計がわずかにずれていたり、原因と結果の間に遅れがあったりすることがあります。そのため、順序付けられた2つのデータセットを結び付けるのが難しくなる場合があります。AsOf join は、この問題やそれに似た問題を解決するための手段です。

(2) One of the problems that AsOf joins are used to solve is finding the value of a varying property at a specific point in time.
　訳：AsOf join が解決に使われる問題の1つは、変化する属性の値を、ある特定の時点について求めることです。

(3) Give me the value of the property as of this time.
　訳：この時刻時点でのその属性の値を教えてください。

(4) More generally, however, AsOf joins embody some common temporal analytic semantics, which can be cumbersome and slow to implement in standard SQL.
　訳：しかしより一般的には、AsOf join は時間に関する分析でよく使われる意味的な処理を具体化したものであり、標準的なSQLで実装すると面倒で遅くなりがちです。

### Portfolio Example Dataset
　訳：ポートフォリオのサンプルデータセット

(5) Let's start with a concrete example. Suppose we have a table of stock `prices` with timestamps.
　訳：具体的な例から始めましょう。タイムスタンプ付きの株価テーブル `prices` があるとします。

(6) We have another table containing portfolio `holdings` at various points in time.
　訳：もう1つ、さまざまな時点でのポートフォリオの保有状況を含むテーブル `holdings` があります。

(7) To load these tables to DuckDB, run:
　訳：これらのテーブルを DuckDB に読み込むには、次を実行します:

```
CREATE TABLE prices AS FROM 'https://duckdb.org/data/prices.csv';
CREATE TABLE holdings AS FROM 'https://duckdb.org/data/holdings.csv';
```

### Inner AsOf Joins
　訳：Inner AsOf Join

(8) We can compute the value of each holding at that point in time by finding the most recent price before the holding's timestamp by using an AsOf Join:
　訳：AsOf Join を使い、保有データのタイムスタンプより前で最も新しい価格を見つけることで、その時点での各保有データの価値を計算できます:

```
SELECT h.ticker, h.when, price * shares AS value
FROM holdings h
ASOF JOIN prices p
       ON h.ticker = p.ticker
      AND h.when >= p.when;
```

(9) It essentially executes a function defined by looking up nearby values in the `prices` table. Note also that missing `ticker` values do not have a match and don't appear in the output.
　訳：これは基本的に、`prices` テーブル内の近くの値を検索することで定義される関数を実行します。また、`ticker` の値が一致しないものは結果に含まれず、出力に現れない点にも注意してください。

### 用語集

- 段落 1：aligned（aligned）＝(時刻などが)そろっている、整合している
- 段落 1：slightly off（slightly off）＝わずかにずれている
- 段落 1：delay（delay）＝遅れ、遅延
- 段落 1：cause and effect（cause and effect）＝原因と結果
- 段落 1：challenging（challenging）＝難しい、骨の折れる
- 段落 1：solving（solve）＝解決する
- 段落 2：varying（varying）＝変化する、変動する
- 段落 3：as of（as of）＝〜時点での
- 段落 4：embody（embody）＝(考えなどを)具体的に体現する、取り入れている
- 段落 4：temporal（temporal）＝時間に関する、時間的な
- 段落 4：semantics（semantics）＝意味論、(処理の)意味的な振る舞い
- 段落 4：cumbersome（cumbersome）＝面倒な、扱いにくい
- 段落 5：concrete（concrete）＝具体的な
- 段落 8：most recent（most recent）＝最新の、直近の
- 段落 9：essentially（essentially）＝基本的には、本質的には
- 段落 9：looking up（look up）＝(値などを)検索して調べる

## 問題 5463：Secrets（232 語）

- DuckDB 公式ドキュメント（MIT）・Normal・https://github.com/duckdb/duckdb-web/blob/main/docs/1.5/operations_manual/securing_duckdb/overview.md

**Q1**（detail）According to paragraph 3, how are persistent secrets stored and protected?
　段落 3 によると、永続シークレットはどのように保存・保護されますか。
- **A. They are saved on disk without encryption, and only the account that launched DuckDB can read or write them.**　（暗号化されずにディスクに保存され、DuckDBを起動したアカウントだけが読み書きできる。）
- B. They are encrypted on disk, and only the account that launched DuckDB can read or write them.　（ディスク上で暗号化されており、DuckDBを起動したアカウントだけが読み書きできる。）
- C. They are held in memory and removed when the DuckDB process exits.　（メモリ上に保持され、DuckDBプロセスが終了すると削除される。）
- D. They are saved on disk without encryption, and any user on the same machine can read them.　（暗号化されずにディスクに保存され、同じマシン上のどのユーザーでも読み取れる。）
- 正解 A（検証モデル A）
- 根拠（段落 3）：These have the same permissions as SSH keys, `600`, i.e., only the user who is running the DuckDB (parent) process can read and write them.
- 解説：段落 3 によると、永続シークレットは暗号化されていない(unencrypted)バイナリ形式でディスクに保存され、権限は `600` なので、DuckDBプロセスを実行しているユーザーだけが読み書きできます。暗号化されているという選択肢は本文と矛盾します。同じマシンの他のユーザーも読めるという選択肢は `600` の権限に反します。メモリ上にのみ保持されるという選択肢は、ディスクに保存されるという記述と合いません。

**Q2**（vocabulary）The word "redact" in paragraph 1 is closest in meaning to ...
　段落 1 の「redact」に最も近い意味はどれですか。
- A. encrypt and store securely
- **B. hide or black out**
- C. delete permanently from disk
- D. copy into a separate log
- 正解 B（検証モデル B）
- 根拠（段落 1）：This will redact any sensitive information such as security keys by default.
- 解説：「redact」は機密情報を伏せる、黒塗りにするという意味です。`allow_unredacted_secrets` を設定すると情報がすべて表示されるという文脈から、デフォルトでは機密部分が隠されると分かります。「encrypt and store securely」は暗号化、「delete permanently from disk」は削除、「copy into a separate log」は複製の意味で、表示するときに機密の部分を伏せるという文脈に合いません。

**Q3**（detail）According to paragraph 5, in which situation do prepared statements protect against SQL injection?
　段落 5 によると、プリペアドステートメントがSQLインジェクションを防げるのはどのような場合ですか。
- A. Users choose the structure of the query, while the data values are supplied by trusted code.　（ユーザーがクエリの構造を選び、データ値は信頼できるコードから与えられる。）
- B. The query is built by joining strings, as long as the user input is limited to IDs.　（クエリは文字列を連結して作られ、ユーザー入力がIDに限られていればよい。）
- C. Users may submit the complete SQL text, provided the values inside it are passed as parameters.　（ユーザーが完全なSQL文を送信してもよく、その中の値がパラメータとして渡されていればよい。）
- **D. The application decides the shape of the query, and only the parameter values come from untrusted sources.**　（アプリケーションがクエリの形を決め、パラメータの値だけが信頼できない入力元から来る。）
- 正解 D（検証モデル D）
- 根拠（段落 5）：Prepared statements protect against SQL injection when you control the query structure but accept untrusted data values
- 解説：段落 5 では、プリペアドステートメントが有効なのは、開発者がクエリ構造を制御し、信頼できないのはデータ値だけの場合だと述べています。ユーザーがSQL文そのものを渡せる場合は、任意のコードの実行を許すのと同じだとされています。そのため、完全なSQL文の送信を認める選択肢と、構造をユーザーが選ぶ選択肢は誤りです。文字列連結を認める選択肢も、段落 6 の「避けるべき」という助言に反します。

### 本文と和訳

### Secrets
　訳：シークレット

(1) Secrets are used to manage credentials to log into third party services like AWS or Azure. DuckDB can show a list of secrets using the `duckdb_secrets()` table function. This will redact any sensitive information such as security keys by default. The `allow_unredacted_secrets` option can be set to show all information contained within a security key. It is recommended not to turn on this option if you are running untrusted SQL input.
　訳：シークレットは、AWSやAzureなどのサードパーティサービスにログインするための認証情報を管理するために使われます。DuckDBでは `duckdb_secrets()` テーブル関数を使ってシークレットの一覧を表示できます。デフォルトでは、セキュリティキーなどの機密情報は伏せられます。`allow_unredacted_secrets` オプションを設定すると、セキュリティキーに含まれるすべての情報を表示できます。信頼できないSQL入力を実行している場合は、このオプションをオンにしないことが推奨されます。

(2) Queries can access the secrets defined in the Secrets Manager. For example, if there is a secret defined to authenticate with a user, who has write privileges to a given AWS S3 bucket, queries may write to that bucket. This is applicable for both persistent and temporary secrets.
　訳：クエリは、Secrets Managerで定義されたシークレットにアクセスできます。たとえば、特定のAWS S3バケットへの書き込み権限を持つユーザーで認証するシークレットが定義されている場合、クエリはそのバケットに書き込めます。これは永続シークレットにも一時シークレットにも当てはまります。

(3) Persistent secrets are stored in unencrypted binary format on the disk. These have the same permissions as SSH keys, `600`, i.e., only the user who is running the DuckDB (parent) process can read and write them.
　訳：永続シークレットは、暗号化されていないバイナリ形式でディスクに保存されます。権限はSSHキーと同じ `600` で、つまり、DuckDBの(親)プロセスを実行しているユーザーだけが読み書きできます。

### Prepared Statements to Prevent SQL Injection
　訳：SQLインジェクションを防ぐためのプリペアドステートメント

(4) Similarly to other SQL databases, it's recommended to use prepared statements in DuckDB to prevent SQL injection.
　訳：他のSQLデータベースと同様に、DuckDBでもSQLインジェクションを防ぐためにプリペアドステートメントを使うことが推奨されます。

(5) > Important: Prepared statements protect against SQL injection when you control the query structure but accept untrusted data values (e.g., user-provided search terms or IDs). If users can supply the SQL query itself, this is equivalent to allowing them to run arbitrary code – see “Untrusted SQL Input”.
　訳：重要:プリペアドステートメントがSQLインジェクションを防げるのは、クエリの構造を自分で制御し、信頼できないデータ値(ユーザーが入力した検索語やIDなど)だけを受け付ける場合です。ユーザーがSQLクエリそのものを渡せる場合、それは任意のコードを実行させることと同じです。「信頼できないSQL入力」を参照してください。

(6) Therefore, avoid concatenating strings for queries:
　訳：したがって、クエリのために文字列を連結するのは避けてください。

```
import duckdb
duckdb.execute("SELECT * FROM (VALUES (32, 'a'), (42, 'b')) t(x) WHERE x = " + str(42)).fetchall()
```

(7) Instead, use prepared statements:
　訳：代わりに、プリペアドステートメントを使ってください。

```
import duckdb
duckdb.execute("SELECT * FROM (VALUES (32, 'a'), (42, 'b')) t(x) WHERE x = ?", [42]).fetchall()
```

### 用語集

- 段落 1：credentials（credentials）＝認証情報(ユーザー名やパスワード、キーなど)
- 段落 1：log into（log into）＝〜にログインする
- 段落 1：redact（redact）＝(機密情報を)伏せる、黒塗りにする
- 段落 1：turn on（turn on）＝(設定などを)オンにする、有効にする
- 段落 1：untrusted（untrusted）＝信頼できない
- 段落 2：authenticate with（authenticate with）＝〜で認証する
- 段落 2：privileges（privilege）＝権限
- 段落 2：persistent（persistent）＝永続的な(保存されて残り続ける)
- 段落 3：unencrypted（unencrypted）＝暗号化されていない
- 段落 3：permissions（permission）＝(ファイルの)アクセス権限
- 段落 4：prepared statements（prepared statement）＝プリペアドステートメント(値をパラメータとして渡すSQL文)
- 段落 4：SQL injection（SQL injection）＝SQLインジェクション(不正なSQLを注入する攻撃)
- 段落 5：protect against（protect against）＝〜から守る、〜を防ぐ
- 段落 5：equivalent to（equivalent to）＝〜と同等で、〜に等しい
- 段落 5：arbitrary（arbitrary）＝任意の、何でもよい
- 段落 6：concatenating（concatenate）＝(文字列を)連結する

## 問題 3361：Scaling workloads（238 語）

- Kubernetes 公式ドキュメント（CC-BY-4.0）・Easy・https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/workloads/management.md

**Q1**（detail）According to the passage, what happens if you manually set the `replicas` field while an HPA manages the Deployment?
　本文によると、HPA が Deployment を管理しているときに `replicas` フィールドを手動で設定するとどうなりますか。
- **A. The autoscaler keeps correcting the number of replicas and discards the value you entered.**　（オートスケーラーはレプリカ数を修正し続け、入力した値を破棄する。）
- B. The HPA pauses its metric monitoring until the manually entered value has been removed again.　（HPA は、手動で入力した値が再び削除されるまでメトリクスの監視を一時停止する。）
- C. Kubernetes rejects the manual update and reports an error on the Deployment or StatefulSet.　（Kubernetes は手動での更新を拒否し、Deployment または StatefulSet に関するエラーを報告する。）
- D. The manual value takes priority, and the HPA only changes it when CPU utilization rises.　（手動の値が優先され、HPA は CPU 使用率が上がったときにだけその値を変更する。）
- 正解 A（検証モデル A）
- 根拠（段落 4）：The HPA continuously reconciles the replica count and overrides any manual changes.
- 解説：段落 4 では、HPA がレプリカ数を継続的に調整し、手動の変更を上書きするとされています。そのため、手動で設定しても HPA に修正されて破棄されます。「監視を一時停止する」「更新を拒否してエラーを報告する」とは書かれていません。また、手動の値が優先されるという選択肢は、手動の変更が上書きされるという内容と逆です。

**Q2**（detail）Which approach does the passage describe as best for changes made by scripts or automation?
　本文は、スクリプトや自動化による変更に最適な方法としてどれを挙げていますか。
- A. Opening the live resource in an editor with `kubectl edit`　（`kubectl edit` でライブのリソースをエディタで開く）
- B. Replacing the entire object each time a change is needed　（変更が必要になるたびにオブジェクト全体を置き換える）
- C. Comparing a configuration file with the live state using `kubectl apply`　（`kubectl apply` で設定ファイルとライブの状態を比較する）
- **D. Updating particular fields through `kubectl patch`**　（`kubectl patch` で特定のフィールドを更新する）
- 正解 D（検証モデル D）
- 根拠（段落 9）：Best for scripted or automated changes.
- 解説：段落 9 で、`kubectl patch` はスクリプトや自動化された変更に最適だと述べられています。`kubectl edit` は段落 8 で一度限りの調整や調査向けとされ、`kubectl apply` は段落 7 で設定をソース管理で維持する場合に向くとされています。オブジェクト全体の置き換えは、本文が避けたい場面として挙げている方法です。

**Q3**（vocabulary）The word "one-off" in paragraph 8 is closest in meaning to ...
　段落 8 の「one-off」に最も近い意味はどれですか。
- A. repeated on a fixed schedule
- **B. done once for a specific need**
- C. applied to many resources together
- D. reviewed by another engineer first
- 正解 B（検証モデル B）
- 根拠（段落 8）：Useful for one-off adjustments or exploration.
- 解説：「one-off」は「一度限りの、その場限りの」という意味です。`kubectl edit` は、繰り返し行う作業ではなく、その場での単発の調整や調査に便利だと説明されています。「repeated on a fixed schedule」（決まった予定で繰り返す）は逆の意味で、「applied to many resources together」「reviewed by another engineer first」は段落 8 に無い話です。

### 本文と和訳

### Scaling workloads
　訳：ワークロードのスケーリング

(1) Scaling adjusts the number of Pod replicas running your application to match demand. Kubernetes supports two approaches:
　訳：スケーリングは、需要に合わせてアプリケーションを実行する Pod レプリカの数を調整します。Kubernetes は 2 つの方法をサポートしています。

(2) - Manual scaling: you set the replica count directly. This works well for predictable, scheduled, or one-off capacity changes where you know the required number of replicas in advance.
　訳：手動スケーリング: レプリカ数を直接設定します。必要なレプリカ数があらかじめわかっている、予測可能な変更、スケジュールされた変更、または一度限りのキャパシティ変更に適しています。

(3) - Automatic scaling: a HorizontalPodAutoscaler (HPA) monitors metrics such as CPU utilization, memory usage, or custom metrics, and adjusts the replica count automatically. This suits workloads with variable or unpredictable demand.
　訳：自動スケーリング: HorizontalPodAutoscaler(HPA)が CPU 使用率、メモリ使用量、カスタムメトリクスなどを監視し、レプリカ数を自動的に調整します。需要が変動する、または予測できないワークロードに向いています。

(4) If a HorizontalPodAutoscaler manages a Deployment or StatefulSet, do not set the `replicas` field manually. The HPA continuously reconciles the replica count and overrides any manual changes.
　訳：HorizontalPodAutoscaler が Deployment または StatefulSet を管理している場合は、`replicas` フィールドを手動で設定しないでください。HPA はレプリカ数を継続的に調整し、手動での変更をすべて上書きします。

(5) For step-by-step instructions on manual scaling, see Scale a Deployment Manually. For automatic scaling, see the HorizontalPodAutoscaler walkthrough.
　訳：手動スケーリングの手順については、「Scale a Deployment Manually」を参照してください。自動スケーリングについては、HorizontalPodAutoscaler のウォークスルーを参照してください。

### Updating resources in place
　訳：リソースのその場での更新

(6) After deploying resources, you often need to make changes without replacing the entire object. Kubernetes provides several approaches for in-place updates, each suited to different workflows:
　訳：リソースをデプロイした後、オブジェクト全体を置き換えずに変更したい場面はよくあります。Kubernetes には、ワークフローごとに適したその場での更新方法がいくつか用意されています。

(7) - Declarative management (`kubectl apply`): compares your configuration file against the live state and applies only the differences. This approach works well when you maintain configuration as code in source control. For details, see server-side apply.
　訳：宣言的管理(`kubectl apply`): 設定ファイルとライブの状態を比較し、差分だけを適用します。設定をコードとしてソース管理で維持している場合に適した方法です。詳細は server-side apply を参照してください。

(8) - Interactive editing (`kubectl edit`): opens the live resource in a text editor, allowing you to make changes directly. Useful for one-off adjustments or exploration.
　訳：対話的な編集(`kubectl edit`): ライブのリソースをテキストエディタで開き、直接変更できます。一度限りの調整や調査に便利です。

(9) - Patch operations (`kubectl patch`): updates specific fields using JSON patch, JSON merge patch, or strategic merge patch. Best for scripted or automated changes. For details, see Update API Objects in Place Using kubectl patch.
　訳：パッチ操作(`kubectl patch`): JSON patch、JSON merge patch、strategic merge patch を使って特定のフィールドを更新します。スクリプトや自動化された変更に最適です。詳細は「Update API Objects in Place Using kubectl patch」を参照してください。

### 用語集

- 段落 1：replicas（replica）＝レプリカ(同じ Pod の複製インスタンス)
- 段落 2：in advance（in advance）＝あらかじめ、事前に
- 段落 3：utilization（utilization）＝使用率
- 段落 3：suits（suit）＝〜に適している
- 段落 3：variable（variable）＝変動する、一定でない
- 段落 4：reconciles（reconcile）＝(現状を望ましい状態に)調整して一致させる
- 段落 4：overrides（override）＝〜を上書きする、優先して無効にする
- 段落 5：walkthrough（walkthrough）＝手順を追った解説、ウォークスルー
- 段落 6：in-place（in-place）＝その場での、置き換えずに行う
- 段落 7：Declarative（declarative）＝宣言的な
- 段落 8：one-off（one-off）＝一度限りの、その場限りの
- 段落 8：exploration（exploration）＝調査、試しに調べてみること

## 問題 2720：Management techniques（201 語）

- Kubernetes 公式ドキュメント（CC-BY-4.0）・Easy・https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/overview/working-with-objects/object-management.md

**Q1**（detail）According to paragraph 2, what happens when different techniques are used on the same Kubernetes object?
　段落 2 によると、同じ Kubernetes オブジェクトに異なる手法を使うとどうなりますか。
- A. Switching techniques on one object is allowed after the first change is reviewed.　（最初の変更がレビューされた後であれば、1つのオブジェクトで手法を切り替えてもよい。）
- B. Combining several techniques on one object gives a complete history of changes.　（1つのオブジェクトに複数の手法を組み合わせると、変更の完全な履歴が得られる。）
- **C. Combining several techniques on one object leads to results that are not defined.**　（1つのオブジェクトに複数の手法を組み合わせると、結果が定義されない状態になる。）
- D. Using one technique for each object causes undefined behavior in the cluster.　（オブジェクトごとに1つの手法を使うと、クラスタで未定義の動作が起こる。）
- 正解 C（検証モデル C）
- 根拠（段落 2）：Mixing and matching techniques for the same object results in undefined behavior.
- 解説：段落 2 によると、同じオブジェクトに複数の手法を混ぜて使うと未定義の動作になります。オブジェクトごとに1つの手法を使うのは推奨される方法なので、「1つの手法で未定義動作になる」は逆です。履歴が得られるという記述や、レビュー後なら切り替えてよいという記述は本文にありません。

**Q2**（main_idea）What is the main idea of the section on imperative commands?
　命令型コマンドに関する節の主旨は何ですか。
- A. It lets a user run operations directly on live objects, which suits tracking past configurations.　（ユーザーがライブオブジェクトに直接操作を行えるため、過去の設定の追跡に向いている。）
- B. It stores each configuration in a file, which suits long-term work that many people review.　（各設定をファイルに保存するため、多くの人がレビューする長期的な作業に向いている。）
- C. It requires several steps before a change reaches the cluster, which suits beginners.　（変更がクラスタに反映されるまでに複数の手順が必要なため、初心者に向いている。）
- **D. It lets a user run operations directly on live objects, which suits getting started or one-time tasks.**　（ユーザーがライブオブジェクトに直接操作を行えるため、使い始めや一度限りの作業に向いている。）
- 正解 D（検証モデル D）
- 根拠（段落 4）：This is the recommended way to get started or to run a one-off task in a cluster.
- 解説：段落 3 と 4 では、命令型コマンドはライブオブジェクトに直接操作し、使い始めや一度限りの作業に推奨されるとしています。過去の設定の履歴は残らないため、履歴追跡に向くという選択肢は誤りです。ファイル保存や複数手順の記述は本文と合いません。コマンドは1ステップで変更できるとされています。

**Q3**（vocabulary）The phrase "audit trail" in paragraph 11 is closest in meaning to ...
　段落 11 の「audit trail」に最も近い意味はどれですか。
- A. a way to compare two different clusters
- B. a backup copy of every deployed object
- **C. a record of who made changes and when**
- D. a quick way to run a single action
- 正解 C（検証モデル C）
- 根拠（段落 11）：Commands do not provide an audit trail associated with changes.
- 解説：「audit trail」は変更に関する記録、つまり誰がいつ何を変更したかを追える記録を指します。この文脈では、コマンドにはそうした変更の記録がないという欠点として挙げられています。「a way to compare two different clusters」「a backup copy of every deployed object」「a quick way to run a single action」は比較・バックアップ・実行の手段の意味で、変更の記録という意味ではありません。

### 本文と和訳

(1) The `kubectl` command-line tool supports several different ways to create and manage Kubernetes objects. This document provides an overview of the different approaches. Read the Kubectl book for details of managing objects by Kubectl.
　訳：`kubectl` コマンドラインツールは、Kubernetes オブジェクトを作成・管理するためのいくつかの異なる方法をサポートしています。このドキュメントでは、それらの異なるアプローチの概要を説明します。Kubectl によるオブジェクト管理の詳細については、Kubectl book を参照してください。

### Management techniques
　訳：管理手法

(2) A Kubernetes object should be managed using only one technique. Mixing and matching techniques for the same object results in undefined behavior.
　訳：Kubernetes オブジェクトは、1つの手法だけを使って管理すべきです。同じオブジェクトに対して複数の手法を混ぜて使うと、未定義の動作になります。

### Imperative commands
　訳：命令型コマンド

(3) When using imperative commands, a user operates directly on live objects in a cluster. The user provides operations to the `kubectl` command as arguments or flags.
　訳：命令型コマンドを使う場合、ユーザーはクラスタ内のライブオブジェクトに対して直接操作を行います。ユーザーは、操作を引数またはフラグとして `kubectl` コマンドに渡します。

(4) This is the recommended way to get started or to run a one-off task in a cluster. Because this technique operates directly on live objects, it provides no history of previous configurations.
　訳：これは、使い始めるときやクラスタ内で一度限りのタスクを実行するときに推奨される方法です。この手法はライブオブジェクトに直接操作を行うため、過去の設定の履歴は残りません。

### Examples
　訳：例

(5) Run an instance of the nginx container by creating a Deployment object:
　訳：Deployment オブジェクトを作成して、nginx コンテナのインスタンスを実行します。

```
kubectl create deployment nginx --image nginx
```

### Trade-offs
　訳：トレードオフ

(6) Advantages compared to object configuration:
　訳：オブジェクト設定と比べた利点:

(7) - Commands are expressed as a single action word.
　訳：コマンドは1つの動作を表す単語として表現されます。

(8) - Commands require only a single step to make changes to the cluster.
　訳：コマンドは、クラスタに変更を加えるのに1つのステップだけで済みます。

(9) Disadvantages compared to object configuration:
　訳：オブジェクト設定と比べた欠点:

(10) - Commands do not integrate with change review processes.
　訳：コマンドは、変更レビューのプロセスと統合されません。

(11) - Commands do not provide an audit trail associated with changes.
　訳：コマンドは、変更に関連する監査証跡を提供しません。

(12) - Commands do not provide a source of records except for what is live.
　訳：コマンドは、現在稼働中のもの以外の記録の元となる情報を提供しません。

(13) - Commands do not provide a template for creating new objects.
　訳：コマンドは、新しいオブジェクトを作成するためのテンプレートを提供しません。

### 用語集

- 段落 1：overview（overview）＝概要、全体像
- 段落 2：Mixing and matching（mix and match）＝異なるものを組み合わせて混ぜて使うこと
- 段落 2：undefined behavior（undefined behavior）＝未定義の動作(仕様で結果が決まっていない動作)
- 段落 3：imperative commands（imperative command）＝命令型コマンド(やる操作を直接指示するコマンド)
- 段落 3：operates directly on（operate on）＝〜に対して直接操作を行う
- 段落 3：live objects（live object）＝クラスタ上で現在稼働中のオブジェクト
- 段落 3：flags（flag）＝コマンドラインのオプション(フラグ)
- 段落 4：get started（get started）＝始める、使い始める
- 段落 4：one-off（one-off）＝一度限りの
- 段落 -：Trade-offs（trade-off）＝トレードオフ(利点と欠点の兼ね合い)
- 段落 7：expressed as（express as）＝〜として表現される
- 段落 10：integrate with（integrate with）＝〜と統合される、連携する
- 段落 10：change review processes（change review process）＝変更レビューのプロセス
- 段落 11：audit trail（audit trail）＝監査証跡(誰がいつ何を変更したかの記録)
- 段落 12：except for（except for）＝〜を除いて

## 問題 3179：Prerequisites（210 語）

- Kubernetes 公式ドキュメント（CC-BY-4.0）・Easy・https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/services-networking/ingress.md

**Q1**（detail）According to the passage, what happens if you create only an Ingress resource and have no Ingress controller?
　本文によると、Ingress リソースだけを作成し、Ingress controller がない場合、どうなりますか。
- **A. The resource does nothing until a controller is present to act on it.**　（コントローラーが存在してそれを処理するまで、そのリソースは何もしない。）
- B. A built-in default controller automatically handles the resource.　（組み込みのデフォルトコントローラーが自動的にそのリソースを処理する。）
- C. The resource works but can only route HTTP traffic.　（そのリソースは動作するが、HTTP トラフィックしかルーティングできない。）
- D. The cluster rejects the resource because no controller is installed.　（コントローラーがインストールされていないため、クラスターはそのリソースを拒否する。）
- 正解 A（検証モデル A）
- 根拠（段落 1）：Only creating an Ingress resource has no effect.
- 解説：段落 1 に、Ingress を実現するには Ingress controller が必要で、Ingress リソースを作るだけでは効果がないとあります。したがって「コントローラーが処理するまで何もしない」が正解です。組み込みのデフォルトコントローラーがあるという記述はありません。リソースが拒否されるとも書かれていません。「HTTP しかルーティングできない」は段落 6 の内容で、コントローラーがない場合の話ではありません。

**Q2**（detail）What does the Kubernetes project recommend about a default IngressClass?
　デフォルトの IngressClass について、Kubernetes プロジェクトは何を推奨していますか。
- A. Kubernetes advises choosing a controller that needs no IngressClass, so that no default has to be defined.　（Kubernetes は、IngressClass を必要としないコントローラーを選び、デフォルトを定義しなくて済むようにすることを勧めている。）
- B. Kubernetes advises a default IngressClass only for controllers that cannot operate without any IngressClass.　（Kubernetes は、IngressClass なしでは動作できないコントローラーに限って、デフォルトの IngressClass を勧めている。）
- **C. Kubernetes advises setting up a default IngressClass regardless of whether the controller could run without one.**　（Kubernetes は、コントローラーが IngressClass なしで動作できるかどうかにかかわらず、デフォルトの IngressClass を設定することを勧めている。）
- D. Kubernetes advises a default IngressClass for all controllers because none of them work without one.　（Kubernetes は、どのコントローラーもデフォルトの IngressClass なしでは動作しないため、すべてのコントローラーにそれを勧めている。）
- 正解 C（検証モデル C）
- 根拠（段落 8）：Even if you use an ingress controller that is able to operate without any IngressClass, the Kubernetes project still recommends that you define a default IngressClass.
- 解説：段落 8 では、IngressClass なしで動作できるコントローラーを使う場合でも、Kubernetes プロジェクトはデフォルトの IngressClass を定義することを推奨しています。つまり、動作できるかどうかにかかわらず推奨されます。「デフォルトが不要なコントローラーを選ぶ」という助言はありません。「動作できないコントローラーに限る」は範囲が違います。「どのコントローラーもデフォルトなしでは動かない」は、一部のコントローラーは動作するという本文の記述に反します。

**Q3**（vocabulary）The word "caveats" in paragraph 4 is closest in meaning to ...
　段落 4 の「caveats」に最も近い意味はどれですか。
- A. steps needed to install a controller in the cluster
- **B. drawbacks or special conditions that you should be aware of**
- C. fees required to license a particular controller
- D. test results that compare the speed of controllers
- 正解 B（検証モデル B）
- 根拠（段落 4）：Make sure you review your Ingress controller's documentation to understand the caveats of choosing it.
- 解説：段落 4 は、コントローラーごとの動作が少しずつ異なる(段落 3)ので、ドキュメントを読んで選択時の「caveats」を理解するよう勧めています。caveats は、知っておくべき欠点や特別な条件、注意点の意味です。ライセンス料、インストール手順、速度比較のような内容は文脈に合いません。

### 本文と和訳

### Prerequisites
　訳：前提条件

(1) You must have an Ingress controller to satisfy an Ingress. Only creating an Ingress resource has no effect.
　訳：Ingress を実現するには、Ingress controller が必要です。Ingress リソースを作成しただけでは何の効果もありません。

(2) You can choose from a number of Ingress controllers.
　訳：Ingress controller は数多くの中から選べます。

(3) Ideally, all Ingress controllers should fit the reference specification. In reality, the various Ingress controllers operate slightly differently.
　訳：理想的には、すべての Ingress controller が基準となる仕様に従うべきです。しかし実際には、Ingress controller ごとに動作が少しずつ異なります。

(4) Make sure you review your Ingress controller's documentation to understand the caveats of choosing it.
　訳：Ingress controller を選ぶ際の注意点を理解するために、必ずその Ingress controller のドキュメントを確認してください。

### The Ingress resource
　訳：Ingress リソース

(5) An Ingress needs `apiVersion`, `kind`, `metadata` and `spec` fields. The name of an Ingress object must be a valid DNS subdomain name. For general information about working with config files, see deploying applications, configuring containers, managing resources. Ingress controllers frequently use annotations to configure behavior. Review the documentation for your choice of ingress controller to learn which annotations are expected and / or supported.
　訳：Ingress には `apiVersion`、`kind`、`metadata`、`spec` の各フィールドが必要です。Ingress オブジェクトの名前は、有効な DNS サブドメイン名でなければなりません。設定ファイルの扱いに関する一般的な情報については、アプリケーションのデプロイ、コンテナーの設定、リソースの管理を参照してください。Ingress controller は、動作を設定するためにアノテーションをよく使います。どのアノテーションが想定され、またはサポートされているかを知るために、選んだ Ingress controller のドキュメントを確認してください。

(6) The Ingress spec has all the information needed to configure a load balancer or proxy server. Most importantly, it contains a list of rules matched against all incoming requests. Ingress resource only supports rules for directing HTTP(S) traffic.
　訳：Ingress の spec には、ロードバランサーやプロキシサーバーを設定するために必要な情報がすべて含まれています。最も重要なこととして、受信するすべてのリクエストと照合されるルールのリストを含んでいます。Ingress リソースがサポートするのは、HTTP(S) トラフィックを振り分けるルールだけです。

(7) If the `ingressClassName` is omitted, a default Ingress class should be defined.
　訳：`ingressClassName` が省略された場合は、デフォルトの Ingress クラスを定義しておく必要があります。

(8) Some ingress controllers work even without the definition of a default IngressClass. Even if you use an ingress controller that is able to operate without any IngressClass, the Kubernetes project still recommends that you define a default IngressClass.
　訳：一部の Ingress controller は、デフォルトの IngressClass が定義されていなくても動作します。IngressClass なしで動作できる Ingress controller を使う場合でも、Kubernetes プロジェクトはデフォルトの IngressClass を定義することを推奨しています。

### 用語集

- 段落 1：satisfy（satisfy）＝(要求を)満たす、実現する
- 段落 2：choose from（choose from）＝〜の中から選ぶ
- 段落 3：Ideally（ideally）＝理想的には
- 段落 3：reference specification（reference specification）＝基準となる仕様
- 段落 3：operate（operate）＝動作する
- 段落 4：Make sure（make sure）＝必ず〜するようにする、確認する
- 段落 4：caveats（caveat）＝注意点、制約事項
- 段落 5：working with（work with）＝〜を扱う
- 段落 5：frequently（frequently）＝しばしば、頻繁に
- 段落 5：annotations（annotation）＝アノテーション(リソースに付ける追加の設定情報)
- 段落 6：load balancer（load balancer）＝ロードバランサー、負荷分散装置
- 段落 6：matched against（match against）＝〜と照合される
- 段落 6：incoming（incoming）＝入ってくる、受信する
- 段落 7：omitted（omit）＝省略される
- 段落 8：recommends（recommend）＝推奨する

## 問題 2595：Pod and container logs（271 語）

- Kubernetes 公式ドキュメント（CC-BY-4.0）・Easy・https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/cluster-administration/logging.md

**Q1**（detail）According to paragraph 4, what should logs have in a cluster?
　段落 4 によると、クラスタ内でログが持つべきものは何ですか。
- **A. A storage location and lifespan separate from the machines and workloads that produce them.**　（ログを生成するマシンやワークロードから切り離された、保存場所と存続期間。）
- B. A storage backend built into Kubernetes, so no external logging solution is required.　（Kubernetes に組み込まれたストレージバックエンド。外部のログソリューションは不要になる。）
- C. A lifespan tied to the container, so logs are removed when the container is replaced.　（コンテナに結び付いた存続期間。コンテナが置き換えられるとログは削除される。）
- D. A storage location on each node, so logs last as long as the pod that wrote them.　（各ノード上の保存場所。ログは、それを書き込んだ Pod が存続する間だけ残る。）
- 正解 A（検証モデル A）
- 根拠（段落 4）：In a cluster, logs should have a separate storage and lifecycle independent of nodes, pods, or containers.
- 解説：段落 4 では、クラスタ内のログはノード、Pod、コンテナから独立した別の保存場所とライフサイクルを持つべきだと述べています。各ノードに保存する案やコンテナに寿命を結び付ける案は、この「独立」という考え方と矛盾します。また段落 5 によると、Kubernetes 自体はログ用のネイティブなストレージを提供しないため、組み込みバックエンドがあるという選択肢も誤りです。

**Q2**（detail）According to paragraph 12, what is `kubectl logs --previous` used for?
　段落 12 によると、`kubectl logs --previous` は何のために使いますか。
- A. Reading logs written before the node was last restarted　（ノードが最後に再起動される前に書き込まれたログを読むこと）
- **B. Reading logs from an earlier run of a container**　（コンテナの以前の実行分のログを読むこと）
- C. Reading logs from the pod that ran before the current one　（現在の Pod より前に動いていた Pod のログを読むこと）
- D. Reading logs from every container in a pod at the same time　（Pod 内のすべてのコンテナのログを同時に読むこと）
- 正解 B（検証モデル B）
- 根拠（段落 12）：You can use `kubectl logs --previous` to retrieve logs from a previous instantiation of a container.
- 解説：段落 12 では、`kubectl logs --previous` はコンテナの以前のインスタンスからログを取得するために使うと説明されています。以前の Pod のログやノード再起動前のログを対象とするとは書かれていません。また、複数コンテナの場合は `-c` フラグでコンテナ名を指定するとあり、すべてのコンテナを同時に読むものではありません。

**Q3**（vocabulary）The word "appending" in paragraph 12 is closest in meaning to ...
　段落 12 の「appending」に最も近い意味はどれですか。
- A. checking for errors
- B. replacing completely
- **C. adding to the end**
- D. hiding from view
- 正解 C（検証モデル C）
- 根拠（段落 12）：If your pod has multiple containers, specify which container's logs you want to access by appending a container name to the command, with a `-c` flag, like so:
- 解説：コマンドの後ろに `-c` フラグとコンテナ名を付け足す、という文脈です。したがって「appending」は「末尾に追加する」という意味になります。「checking for errors」（確かめる）・「replacing completely」（置き換える）・「hiding from view」（隠す）では、コマンドに `-c` とコンテナ名を付け足すという文脈になりません。

### 本文と和訳

(1) Application logs can help you understand what is happening inside your application. The logs are particularly useful for debugging problems and monitoring cluster activity. Most modern applications have some kind of logging mechanism. Likewise, container engines are designed to support logging. The easiest and most adopted logging method for containerized applications is writing to standard output and standard error streams.
　訳：アプリケーションログは、アプリケーション内部で何が起きているかを理解するのに役立ちます。ログは、問題のデバッグやクラスタのアクティビティの監視に特に便利です。最近のアプリケーションの多くには、何らかのロギング機構があります。同様に、コンテナエンジンもロギングをサポートするように設計されています。コンテナ化されたアプリケーションで最も簡単で、最も広く採用されているロギング方法は、標準出力と標準エラーストリームへの書き込みです。

(2) However, the native functionality provided by a container engine or runtime is usually not enough for a complete logging solution.
　訳：しかし、コンテナエンジンやランタイムが提供するネイティブの機能だけでは、完全なロギングソリューションとしては通常不十分です。

(3) For example, you may want to access your application's logs if a container crashes, a pod gets evicted, or a node dies.
　訳：たとえば、コンテナがクラッシュしたり、Pod が退去させられたり、ノードが停止したりした場合でも、アプリケーションのログにアクセスしたいことがあります。

(4) In a cluster, logs should have a separate storage and lifecycle independent of nodes, pods, or containers. This concept is called cluster-level logging.
　訳：クラスタでは、ログはノード、Pod、コンテナから独立した、別個のストレージとライフサイクルを持つべきです。この考え方はクラスタレベルロギングと呼ばれます。

(5) Cluster-level logging architectures require a separate backend to store, analyze, and query logs. Kubernetes does not provide a native storage solution for log data. Instead, there are many logging solutions that integrate with Kubernetes. The following sections describe how to handle and store logs on nodes.
　訳：クラスタレベルロギングのアーキテクチャには、ログを保存、分析、クエリするための別個のバックエンドが必要です。Kubernetes はログデータ用のネイティブなストレージソリューションを提供していません。その代わり、Kubernetes と連携する多くのロギングソリューションがあります。以下のセクションでは、ノード上でログを扱い、保存する方法を説明します。

### Pod and container logs
　訳：Pod とコンテナのログ

(6) Kubernetes captures logs from each container in a running Pod.
　訳：Kubernetes は、実行中の Pod 内の各コンテナからログを取得します。

(7) This example uses a manifest for a `Pod` with a container that writes text to the standard output stream, once per second.
　訳：この例では、1 秒に 1 回、標準出力ストリームにテキストを書き込むコンテナを持つ `Pod` のマニフェストを使用します。

(8) To run this pod, use the following command:
　訳：この Pod を実行するには、次のコマンドを使用します。

```
kubectl apply -f https://k8s.io/examples/debug/counter-pod.yaml
```

(9) The output is:
　訳：出力は次のとおりです。

```
pod/counter created
```

(10) To fetch the logs, use the `kubectl logs` command, as follows:
　訳：ログを取得するには、次のように `kubectl logs` コマンドを使用します。

```
kubectl logs counter
```

(11) The output is similar to:
　訳：出力は次のようになります。

```
0: Fri Apr  1 11:42:23 UTC 2022
1: Fri Apr  1 11:42:24 UTC 2022
2: Fri Apr  1 11:42:25 UTC 2022
```

(12) You can use `kubectl logs --previous` to retrieve logs from a previous instantiation of a container. If your pod has multiple containers, specify which container's logs you want to access by appending a container name to the command, with a `-c` flag, like so:
　訳：`kubectl logs --previous` を使うと、コンテナの以前のインスタンスからログを取得できます。Pod に複数のコンテナがある場合は、次のように、コマンドに `-c` フラグを付けてコンテナ名を追加し、どのコンテナのログにアクセスしたいかを指定します。

```
kubectl logs counter -c count
```

### 用語集

- 段落 1：Likewise（likewise）＝同様に
- 段落 1：containerized（containerized）＝コンテナ化された
- 段落 1：standard output（standard output）＝標準出力
- 段落 2：native（native）＝標準で組み込まれている、ネイティブの
- 段落 3：crashes（crash）＝異常終了する、クラッシュする
- 段落 3：evicted（evict）＝(Pod などが)ノードから追い出される、退去させられる
- 段落 4：lifecycle（lifecycle）＝ライフサイクル、存続期間
- 段落 5：backend（backend）＝バックエンド(ログを保存・処理する裏側のシステム)
- 段落 5：integrate with（integrate with）＝~と連携する、統合される
- 段落 7：manifest（manifest）＝マニフェスト(リソースの定義ファイル)
- 段落 10：fetch（fetch）＝取得する
- 段落 12：retrieve（retrieve）＝取り出す、取得する
- 段落 12：instantiation（instantiation）＝(コンテナの)インスタンス、起動された実体
- 段落 12：appending（append）＝末尾に追加すること
- 段落 12：flag（flag）＝フラグ(コマンドのオプション)
- 段落 12：like so（like so）＝このように

## 問題 2721：Imperative object configuration（256 語）

- Kubernetes 公式ドキュメント（CC-BY-4.0）・Easy・https://github.com/kubernetes/website/blob/main/content/en/docs/concepts/overview/working-with-objects/object-management.md

**Q1**（detail）According to the passage, what does the `replace` command do to an object?
　本文によると、`replace` コマンドはオブジェクトに対して何をしますか。
- A. It deletes the object first and then recreates it with the fields updated by the cluster.　（まずオブジェクトを削除し、クラスタが更新したフィールドを使って作り直す。）
- B. It merges the new spec with the existing one and keeps changes missing from the file.　（新しい仕様を既存の仕様とマージし、ファイルにない変更を保持する。）
- C. It updates only the fields listed in the file and leaves every other field unchanged.　（ファイルに書かれたフィールドだけを更新し、他のフィールドはすべて変更しない。）
- **D. It swaps in the new spec and discards changes that the file does not contain.**　（新しい仕様に置き換え、ファイルに含まれない変更を破棄する。）
- 正解 D（検証モデル D）
- 根拠（段落 2）：The imperative `replace` command replaces the existing spec with the newly provided one, dropping all changes to the object missing from the configuration file.
- 解説：段落 2 によると、`replace` は既存の仕様を新しく与えられたものに置き換え、設定ファイルにない変更を捨てます。マージして保持するという選択肢や、指定したフィールドだけ更新するという選択肢は、この動作と矛盾します。オブジェクトを削除して作り直すという記述も本文にありません。

**Q2**（purpose）Why does the author mention Services of type `LoadBalancer` in paragraph 2?
　段落 2 で著者が `LoadBalancer` 型のServiceに言及しているのはなぜですか。
- **A. Their `externalIPs` field is changed by the cluster, not by the configuration file.**　（`externalIPs` フィールドが設定ファイルではなくクラスタによって変更されるから。）
- B. Their spec is too large for a single YAML or JSON file to describe fully.　（仕様が大きすぎて、1つのYAMLまたはJSONファイルでは完全に記述できないから。）
- C. Their type can only be changed by deleting and recreating the whole object.　（種類を変更するには、オブジェクト全体を削除して作り直すしかないから。）
- D. Their configuration file is stored in Git, so it is reviewed before each push.　（設定ファイルがGitに保存されており、pushのたびにレビューされるから。）
- 正解 A（検証モデル A）
- 根拠（段落 2）：Services of type `LoadBalancer`, for example, have their `externalIPs` field updated independently from the configuration by the cluster.
- 解説：段落 2 は、`LoadBalancer` 型のServiceでは `externalIPs` がクラスタによって設定ファイルとは別に更新されるため、`replace` を使うべきでない例だと述べています。Gitでの保存やレビューは利点の話であり、この理由とは無関係です。仕様が大きすぎるという記述も本文にありません。

**Q3**（inference）What can be inferred from paragraph 18 about working with imperative object configuration?
　段落 18 から、命令型オブジェクト設定の扱いについて何が推測できますか。
- A. Configuration files will be removed automatically when the objects they define are deleted.　（設定ファイルは、それが定義するオブジェクトが削除されると自動的に削除される。）
- **B. Updates made directly to live objects will be lost if they are not copied into the files.**　（稼働中のオブジェクトに直接加えた更新は、ファイルに反映しないと失われる。）
- C. Changes to the files will be rejected unless they have passed a review in Git first.　（ファイルへの変更は、事前にGitでレビューを通過しない限り拒否される。）
- D. Directories of configuration files will be ignored whenever a file is replaced.　（ファイルが置き換えられるときは常に、設定ファイルのディレクトリが無視される。）
- 正解 B（検証モデル B）
- 根拠（段落 18）：Updates to live objects must be reflected in configuration files, or they will be lost during the next replacement.
- 解説：段落 18 は、稼働中のオブジェクトへの更新を設定ファイルに反映しないと、次の置き換えの際に失われると述べています。ここから、ファイルに反映していない直接の変更は消えると推測できます。Gitでのレビューやファイルの自動削除、ディレクトリの無視といった内容は本文で述べられていません。

### 本文と和訳

### Imperative object configuration
　訳：命令型オブジェクト設定

(1) In imperative object configuration, the kubectl command specifies the operation (create, replace, etc.), optional flags and at least one file name. The file specified must contain a full definition of the object in YAML or JSON format.
　訳：命令型オブジェクト設定では、kubectl コマンドが操作(create、replace など)、任意のフラグ、そして少なくとも1つのファイル名を指定します。指定するファイルには、YAML または JSON 形式でオブジェクトの完全な定義が含まれていなければなりません。

(2) The imperative `replace` command replaces the existing spec with the newly provided one, dropping all changes to the object missing from the configuration file. This approach should not be used with resource types whose specs are updated independently of the configuration file. Services of type `LoadBalancer`, for example, have their `externalIPs` field updated independently from the configuration by the cluster.
　訳：命令型の `replace` コマンドは、既存の仕様を新しく与えられたものに置き換え、設定ファイルにないオブジェクトへの変更をすべて破棄します。この方法は、仕様が設定ファイルとは別に更新されるリソースタイプには使うべきではありません。たとえば、`LoadBalancer` タイプの Service は、`externalIPs` フィールドが設定とは無関係にクラスタによって更新されます。

### Examples
　訳：例

(3) Create the objects defined in a configuration file:
　訳：設定ファイルで定義されたオブジェクトを作成する:

```
kubectl create -f nginx.yaml
```

(4) Delete the objects defined in two configuration files:
　訳：2つの設定ファイルで定義されたオブジェクトを削除する:

```
kubectl delete -f nginx.yaml -f redis.yaml
```

(5) Update the objects defined in a configuration file by overwriting the live configuration:
　訳：稼働中の設定を上書きして、設定ファイルで定義されたオブジェクトを更新する:

```
kubectl replace -f nginx.yaml
```

### Trade-offs
　訳：トレードオフ

(6) Advantages compared to imperative commands:
　訳：命令型コマンドと比べた利点:

(7) - Object configuration can be stored in a source control system such as Git.
　訳：オブジェクト設定は、Git などのソース管理システムに保存できます。

(8) - Object configuration can integrate with processes such as reviewing changes before push and audit trails.
　訳：オブジェクト設定は、push 前の変更レビューや監査証跡といったプロセスと連携できます。

(9) - Object configuration provides a template for creating new objects.
　訳：オブジェクト設定は、新しいオブジェクトを作成するためのテンプレートになります。

(10) Disadvantages compared to imperative commands:
　訳：命令型コマンドと比べた欠点:

(11) - Object configuration requires basic understanding of the object schema.
　訳：オブジェクト設定には、オブジェクトスキーマの基本的な理解が必要です。

(12) - Object configuration requires the additional step of writing a YAML file.
　訳：オブジェクト設定には、YAML ファイルを書くという追加の手順が必要です。

(13) Advantages compared to declarative object configuration:
　訳：宣言型オブジェクト設定と比べた利点:

(14) - Imperative object configuration behavior is simpler and easier to understand.
　訳：命令型オブジェクト設定の動作は、より単純で理解しやすいです。

(15) - As of Kubernetes version 1.5, imperative object configuration is more mature.
　訳：Kubernetes バージョン 1.5 の時点では、命令型オブジェクト設定のほうが成熟しています。

(16) Disadvantages compared to declarative object configuration:
　訳：宣言型オブジェクト設定と比べた欠点:

(17) - Imperative object configuration works best on files, not directories.
　訳：命令型オブジェクト設定は、ディレクトリではなくファイルに対して最もうまく機能します。

(18) - Updates to live objects must be reflected in configuration files, or they will be lost during the next replacement.
　訳：稼働中のオブジェクトへの更新は設定ファイルに反映しなければならず、そうしないと次の置き換えの際に失われます。

### 用語集

- 段落 1：specifies（specify）＝〜を指定する
- 段落 1：flags（flag）＝フラグ(コマンドのオプション)
- 段落 2：replaces（replace）＝〜を置き換える
- 段落 2：dropping（drop）＝〜を捨てる、失わせる
- 段落 2：independently of（independently of）＝〜とは無関係に、〜とは別に
- 段落 5：overwriting（overwrite）＝〜を上書きする
- 段落 5：live configuration（live configuration）＝稼働中の設定(クラスタ上で現在有効な設定)
- 段落 -：Trade-offs（trade-off）＝トレードオフ(利点と欠点の兼ね合い)
- 段落 7：source control system（source control system）＝ソース管理システム
- 段落 8：integrate with（integrate with）＝〜と統合される、連携する
- 段落 8：audit trails（audit trail）＝監査証跡(誰がいつ何を変更したかの記録)
- 段落 9：template（template）＝ひな形、テンプレート
- 段落 11：schema（schema）＝スキーマ(データ構造の定義)
- 段落 15：mature（mature）＝成熟した、安定した
- 段落 18：reflected in（reflect in）＝〜に反映される

## 問題 2749：Use the `environment` attribute（210 語）

- Docker 公式ドキュメント（Apache-2.0）・Easy・https://github.com/docker/docs/blob/main/content/manuals/compose/how-tos/environment-variables/set-environment-variables.md

**Q1**（main_idea）What is the main purpose of this section?
　このセクションの主な目的は何ですか。
- A. It explains how to store passwords safely by using secrets in Compose.　（Compose でシークレットを使ってパスワードを安全に保存する方法を説明している。）
- **B. It explains how to define environment variables for containers in a Compose file.**　（Compose ファイルでコンテナの環境変数を定義する方法を説明している。）
- C. It describes how to run a container with the `docker run -e` command.　（`docker run -e` コマンドでコンテナを実行する方法を説明している。）
- D. It compares list syntax and mapping syntax for defining Compose services.　（Compose のサービスを定義するためのリスト構文とマッピング構文を比較している。）
- 正解 B（検証モデル B）
- 根拠（段落 3）：You can set environment variables directly in your container's environment with the `environment` attribute in your `compose.yaml`.
- 解説：このセクションは `environment` 属性を使って Compose ファイルでコンテナの環境変数を設定する方法が中心です。シークレットは段落 2 で軽く触れられるだけで主題ではありません。リスト構文とマッピング構文は同じ意味になると示されるだけで、比較が目的ではありません。`docker run -e` も補足で言及されるにすぎません。

**Q2**（detail）According to paragraph 8, what happens when you write `- DEBUG` and the variable is not set in the shell?
　段落 8 によると、`- DEBUG` と書いてシェルに変数が設定されていない場合、どうなりますか。
- A. Compose warns you only when the variable is missing from the `.env` file.　（Compose は変数が `.env` ファイルにない場合にのみ警告する。）
- B. Compose stops the container when the variable is missing from the shell.　（変数がシェルに存在しない場合、Compose はコンテナを停止する。）
- **C. Compose does not show a warning when the variable is missing from the shell.**　（変数がシェルに存在しなくても、Compose は警告を表示しない。）
- D. Compose uses a default value of true when the variable is missing from the shell.　（変数がシェルに存在しない場合、Compose はデフォルト値として true を使う。）
- 正解 C（検証モデル C）
- 根拠（段落 8）：Note that in this case no warning is issued if the `DEBUG` variable in the shell environment is not set.
- 解説：値を指定せず `- DEBUG` と書く場合、シェルに `DEBUG` が設定されていなくても警告は出ません。コンテナの停止やデフォルト値 true の使用は述べられていません。また、警告が出るのは段落 9 の変数展開を使う場合で、シェルと `.env` の両方に設定がないときです。

**Q3**（vocabulary）The phrase "straight through" in paragraph 7 is closest in meaning to ...
　段落 7 の「straight through」に最も近い意味はどれですか。
- A. changing into another form
- B. saving for later
- C. blocking completely
- **D. passing along unchanged**
- 正解 D（検証モデル D）
- 根拠（段落 7）：You can choose not to set a value and pass the environment variables from your shell straight through to your containers.
- 解説：「straight through」は、途中で値を変えずにそのまま渡すという意味で、シェルの環境変数が変更されずコンテナに渡されることを表します。他の選択肢はこの文脈に合いません。

### 本文と和訳

(1) A container's environment is not set until there's an explicit entry in the service configuration to make this happen. With Compose, there are two ways you can set environment variables in your containers with your Compose file.
　訳：コンテナの環境は、サービス設定に明示的な項目を書かない限り設定されません。Compose では、Compose ファイルを使ってコンテナに環境変数を設定する方法が2つあります。

(2) > Don't use environment variables to pass sensitive information, such as passwords, in to your containers. Use secrets instead.
　訳：パスワードなどの機密情報をコンテナに渡すために環境変数を使わないでください。代わりにシークレットを使ってください。

### Use the `environment` attribute
　訳：`environment` 属性を使う

(3) You can set environment variables directly in your container's environment with the `environment` attribute in your `compose.yaml`.
　訳：`compose.yaml` の `environment` 属性を使うと、コンテナの環境に直接環境変数を設定できます。

(4) It supports both list and mapping syntax:
　訳：リスト構文とマッピング構文の両方に対応しています。

```
services:
  webapp:
    environment:
      DEBUG: "true"
```

(5) is equivalent to
　訳：これは次と同等です。

```
services:
  webapp:
    environment:
      - DEBUG=true
```

(6) See `environment` attribute for more examples on how to use it.
　訳：使い方の例をさらに見るには、`environment` 属性を参照してください。

### Additional information
　訳：補足情報

(7) - You can choose not to set a value and pass the environment variables from your shell straight through to your containers. It works in the same way as `docker run -e VARIABLE ...`:
　訳：値を設定せずに、シェルの環境変数をそのままコンテナに渡すこともできます。これは `docker run -e VARIABLE ...` と同じように動作します。

```
web:
  environment:
    - DEBUG
```

(8) The value of the `DEBUG` variable in the container is taken from the value for the same variable in the shell in which Compose is run. Note that in this case no warning is issued if the `DEBUG` variable in the shell environment is not set.
　訳：コンテナ内の `DEBUG` 変数の値は、Compose を実行しているシェルの同名の変数の値から取得されます。この場合、シェル環境で `DEBUG` 変数が設定されていなくても警告は出ない点に注意してください。

(9) - You can also take advantage of interpolation. In the following example, the result is similar to the one above but Compose gives you a warning if the `DEBUG` variable is not set in the shell environment or in an `.env` file in the project directory.
　訳：変数展開を利用することもできます。次の例では、結果は上と似ていますが、`DEBUG` 変数がシェル環境にも、プロジェクトディレクトリの `.env` ファイルにも設定されていない場合、Compose が警告を出します。

```
web:
  environment:
    - DEBUG=${DEBUG}
```

### 用語集

- 段落 1：explicit（explicit）＝明示的な、はっきり書かれた
- 段落 1：entry（entry）＝(設定ファイル内の)項目、記述
- 段落 2：pass（pass）＝(値や情報を)渡す
- 段落 2：sensitive（sensitive）＝機密の、取り扱いに注意が必要な
- 段落 2：secrets（secret）＝シークレット(機密情報を安全に渡すための仕組み)
- 段落 2：instead（instead）＝代わりに
- 段落 4：mapping（mapping）＝マッピング(キーと値の対応で書く形式)
- 段落 4：syntax（syntax）＝構文、書き方の規則
- 段落 5：equivalent to（be equivalent to）＝~と同等である
- 段落 7：straight through（straight through）＝そのまま直接、途中で変更せずに
- 段落 8：is taken from（take from）＝~から取得される
- 段落 8：Note that（note that）＝~に注意してください
- 段落 8：issued（issue）＝(警告などが)出される
- 段落 9：take advantage of（take advantage of）＝~を活用する
- 段落 9：interpolation（interpolation）＝変数展開(文字列中に変数の値を埋め込むこと)

## 問題 2815：Connect with the linking system（311 語）

- Docker 公式ドキュメント（Apache-2.0）・Easy・https://github.com/docker/docs/blob/main/content/manuals/engine/network/links.md

**Q1**（main_idea）What is the main purpose of this section?
　このセクションの主な目的は何ですか。
- A. To show how port mappings replace the linking system for containers on user-defined networks　（ユーザー定義ネットワーク上のコンテナで、ポートマッピングがリンクシステムに取って代わる仕組みを示すこと）
- **B. To explain how naming containers supports linking and how to give a container a name with a flag**　（コンテナに名前を付けることがリンクをどう支えるかと、フラグでコンテナに名前を付ける方法を説明すること）
- C. To explain how Docker generates container names automatically and why those names cannot be changed　（Dockerがコンテナ名を自動生成する仕組みと、その名前を変更できない理由を説明すること）
- D. To compare the default bridge with user-defined bridges and list their differences in networking　（デフォルトブリッジとユーザー定義ブリッジを比較し、ネットワーク上の違いを列挙すること）
- 正解 B（検証モデル B）
- 根拠（段落 3）：To establish links, Docker relies on the names of your containers.
- 解説：このセクションは、Dockerがリンクの確立にコンテナ名を使うことと、`--name` フラグで名前を付ける方法を説明しています。ポートマッピングがリンクに取って代わるとは書かれておらず、ポートマッピングは接続方法の一つにすぎないと述べられています。自動生成される名前に触れていますが、「自分で名前を付けることもできる」と説明しているので、名前を変更できない理由を説くものではありません。ブリッジの違いは冒頭で別ページへの参照として示されるだけで、主題ではありません。

**Q2**（vocabulary）The word "establish" in paragraph 3 is closest in meaning to ...
　段落 3 の「establish」に最も近い意味はどれですか。
- A. to delete
- **B. to create**
- C. to inspect
- D. to rename
- 正解 B（検証モデル B）
- 根拠（段落 3）：To establish links, Docker relies on the names of your containers.
- 解説：「establish links」は「リンクを作る・確立する」という意味で、「to create」が最も近いです。この段落はリンクを作るためにコンテナ名を使うという内容で、削除・調査・名前変更の意味ではありません。

**Q3**（detail）According to the passage, what happens to a container started with the `--rm` flag?
　本文によると、`--rm` フラグ付きで起動したコンテナはどうなりますか。
- A. The old container is deleted automatically when a new one takes the same name.　（新しいコンテナが同じ名前を使うと、古いコンテナが自動的に削除される。）
- **B. The container is removed as soon as it has stopped running.**　（コンテナは、停止するとすぐに削除される。）
- C. The container is deleted right after it is created, which frees its name for reuse.　（コンテナは作成直後に削除され、その名前を再利用できるようになる。）
- D. The container stays stopped until you remove it with `docker container rm`.　（コンテナは停止したまま残り、`docker container rm` で削除するまでそのままになる。）
- 正解 B（検証モデル B）
- 根拠（段落 9）：This deletes the container immediately after it is stopped.
- 解説：`--rm` フラグを付けると、コンテナは停止した直後に削除されます。作成直後に削除されるわけではなく、タイミングが誤りです。同じ名前の新しいコンテナで古いものが自動削除されるとも書かれておらず、むしろ手動で削除する必要があると述べています。停止したまま残るという選択肢は、`--rm` の効果と矛盾します。

**Q4**（inference）What can be inferred about running a second container with `--name web` while the first `web` container still exists?
　最初の `web` コンテナがまだ存在している状態で、`--name web` を付けて2つ目のコンテナを実行しようとした場合、何が推測できますか。
- **A. Docker would refuse to create the second container because the name `web` is already in use.**　（`web` という名前がすでに使われているため、Dockerは2つ目のコンテナの作成を拒否する。）
- B. Docker would create the second container and stop the first one with the same name.　（Dockerは2つ目のコンテナを作成し、同じ名前を持つ最初のコンテナを停止する。）
- C. Docker would rename the first container automatically so that both containers can exist.　（両方のコンテナが存在できるように、Dockerは最初のコンテナを自動的にリネームする。）
- D. Docker would create both containers and link them together because they share a name.　（名前が同じなので、Dockerは両方のコンテナを作成し、互いにリンクさせる。）
- 正解 A（検証モデル A）
- 根拠（段落 9）：If you want to reuse a container name you must delete the old container (with `docker container rm`) before you can create a new container with the same name.
- 解説：コンテナ名は一意でなければならず、同じ名前で新しいコンテナを作るには、先に古いコンテナを削除する必要があります。したがって、古いコンテナが残っている状態で同じ名前を指定すると、作成は拒否されると推測できます。自動リネーム、古いコンテナの自動停止、同名コンテナ同士の自動リンクは本文に書かれておらず、「一つのコンテナにしか `web` と付けられない」という記述とも合いません。

### 本文と和訳

### Connect with the linking system
　訳：リンクシステムで接続する

(1) > This section covers the legacy link feature in the default `bridge` network. Refer to differences between user-defined bridges and the default bridge for more information on links in user-defined networks.
　訳：このセクションでは、デフォルトの `bridge` ネットワークにおけるレガシーなリンク機能を扱います。ユーザー定義ネットワークでのリンクについては、ユーザー定義ブリッジとデフォルトブリッジの違いを参照してください。

(2) Network port mappings are not the only way Docker containers can connect to one another. Docker also has a linking system that allows you to link multiple containers together and send connection information from one to another. When containers are linked, information about a source container can be sent to a recipient container. This allows the recipient to see selected data describing aspects of the source container.
　訳：Dockerコンテナ同士を接続する方法は、ネットワークのポートマッピングだけではありません。Dockerにはリンクシステムもあり、複数のコンテナをリンクして、あるコンテナから別のコンテナへ接続情報を送ることができます。コンテナがリンクされると、ソースコンテナに関する情報を受信側のコンテナに送れます。これにより、受信側はソースコンテナのさまざまな側面を表す、選択されたデータを参照できます。

### The importance of naming
　訳：名前付けの重要性

(3) To establish links, Docker relies on the names of your containers. You've already seen that each container you create has an automatically created name; indeed you've become familiar with our old friend `nostalgic_morse` during this guide. You can also name containers yourself. This naming provides two useful functions:
　訳：リンクを確立するために、Dockerはコンテナの名前を頼りにします。作成したコンテナにはそれぞれ自動的に名前が付けられることはすでにご覧のとおりで、このガイドの中でもおなじみの `nostalgic_morse` に何度も出会ってきました。コンテナに自分で名前を付けることもできます。名前を付けることには、次の2つの便利な役割があります。

(4) - It can be useful to name containers that do specific functions in a way that makes it easier for you to remember them, for example naming a container containing a web application `web`.
　訳：特定の機能を担うコンテナに、覚えやすい名前を付けられます。たとえば、Webアプリケーションを含むコンテナに `web` と名付けることができます。

(5) - It provides Docker with a reference point that allows it to refer to other containers, for example, you can specify to link the container `web` to container `db`.
　訳：Dockerが他のコンテナを指し示すための参照先になります。たとえば、コンテナ `web` をコンテナ `db` にリンクするよう指定できます。

(6) You can name your container by using the `--name` flag, for example:
　訳：コンテナに名前を付けるには、たとえば次のように `--name` フラグを使います。

```
$ docker run -d -P --name web training/webapp python app.py
```

(7) This launches a new container and uses the `--name` flag to name the container `web`. You can see the container's name using the `docker ps` command.
　訳：これにより新しいコンテナが起動し、`--name` フラグでコンテナに `web` という名前が付けられます。コンテナの名前は `docker ps` コマンドで確認できます。

```
$ docker ps -l

CONTAINER ID  IMAGE                  COMMAND        CREATED       STATUS       PORTS                    NAMES
aed84ee21bde  training/webapp:latest python app.py  12 hours ago  Up 2 seconds 0.0.0.0:49154->5000/tcp  web
```

(8) You can also use `docker inspect` to return the container's name.
　訳：`docker inspect` を使ってコンテナの名前を取得することもできます。

(9) > Container names must be unique. That means you can only call one container `web`. If you want to reuse a container name you must delete the old container (with `docker container rm`) before you can create a new container with the same name. As an alternative you can use the `--rm` flag with the `docker run` command. This deletes the container immediately after it is stopped.
　訳：コンテナ名は一意でなければなりません。つまり、`web` という名前を付けられるコンテナは1つだけです。コンテナ名を再利用したい場合は、同じ名前の新しいコンテナを作成する前に、古いコンテナを(`docker container rm` で)削除する必要があります。別の方法として、`docker run` コマンドに `--rm` フラグを付けることもできます。これにより、コンテナは停止した直後に削除されます。

### 用語集

- 段落 1：legacy（legacy）＝旧式の、従来の
- 段落 1：Refer to（refer to）＝〜を参照する
- 段落 1：user-defined（user-defined）＝ユーザーが定義した、ユーザー定義の
- 段落 2：port mappings（port mapping）＝ポートマッピング(コンテナのポートとホストのポートの対応付け)
- 段落 2：recipient（recipient）＝受け取る側、受信側
- 段落 2：aspects（aspect）＝側面、要素
- 段落 3：establish（establish）＝(関係や接続を)確立する、作る
- 段落 3：relies on（rely on）＝〜に頼る、〜に依存する
- 段落 3：indeed（indeed）＝実際に、確かに
- 段落 5：reference point（reference point）＝基準点、参照先
- 段落 7：launches（launch）＝(プログラムやコンテナを)起動する
- 段落 9：unique（unique）＝一意の、重複しない
- 段落 9：alternative（alternative）＝代わりの方法、代替手段
- 段落 9：immediately（immediately）＝直ちに、すぐに

## 問題 2829：Configuration（202 語）

- Docker 公式ドキュメント（Apache-2.0）・Easy・https://github.com/docker/docs/blob/main/content/manuals/engine/storage/containerd.md

**Q1**（detail）What does setting `lazy-pull` to `false` in `daemon.json` do?
　`daemon.json` で `lazy-pull` を `false` に設定すると、どうなりますか。
- **A. It turns off lazy pulling so that images are downloaded with their full content.**　（遅延プルを無効にし、イメージが完全な内容でダウンロードされるようにする。）
- B. It switches the daemon to the containerd image store at the next restart.　（次回の再起動時にデーモンを containerd イメージストアに切り替える。）
- C. It turns on lazy pulling for every snapshotter in the default list.　（デフォルトのリストにあるすべてのスナップショッターで遅延プルを有効にする。）
- D. It removes images that were already pulled lazily from the disk.　（すでに遅延プルされたイメージをディスクから削除する。）
- 正解 A（検証モデル A）
- 根拠（段落 1）：To disable lazy-pulling, set the `lazy-pull` feature to `false` in `/etc/docker/daemon.json`:
- 解説：段落 1 と 2 から、`lazy-pull` を `false` にすると遅延プルが無効になり、再プルで不足分の内容をダウンロードできます。デフォルトのリストの外のスナップショッターで有効にするには `true` にするので、「デフォルトのリストにあるすべてで有効にする」は誤りです。containerd イメージストアへの切り替えは別の `containerd-migration` 機能の話です。すでに遅延プルされたイメージは削除されず、再度プルするよう説明されています。

**Q2**（main_idea）How does the passage describe the automatic migration feature?
　この文章は自動移行機能をどのように説明していますか。
- A. The feature is experimental, and it is the recommended way for all users to move to the containerd image store.　（この機能は実験的だが、すべてのユーザーが containerd イメージストアに移行するための推奨方法である。）
- B. The feature works only on systems that use systemd and is disabled on all others.　（この機能は systemd を使うシステムでのみ動作し、それ以外では無効である。）
- C. The feature is stable, but users must remove all their containers before turning it on.　（この機能は安定しているが、有効にする前にすべてのコンテナを削除しなければならない。）
- **D. The feature is optional and not yet proven, so users are advised to begin with a clean setup and make backups.**　（この機能は任意で、まだ十分に実証されていないため、クリーンな環境から始め、バックアップを取ることが勧められている。）
- 正解 D（検証モデル D）
- 根拠（段落 4）：This feature is experimental. It's provided for those who want to test it, but starting fresh is the recommended approach.
- 解説：段落 4 と 5 によると、自動移行は実験的で、新規に始めることが推奨され、使う前にバックアップを取るよう注意されています。自動移行を推奨方法とする選択肢は、「starting fresh is the recommended approach」と矛盾します。安定していると述べる選択肢も、「experimental」と合いません。systemd は環境変数の設定例にすぎず、この機能が systemd 限定という記述はありません。

**Q3**（detail）Under the example threshold of `200M`, what must be true for the daemon to switch to the containerd image store?
　例の `200M` というしきい値では、デーモンが containerd イメージストアに切り替わるには何が成り立つ必要がありますか。
- A. Its overlay2 data has been deleted from disk before the restart.　（再起動の前に overlay2 のデータがディスクから削除されている。）
- B. Its image layers total more than 200M, but all containers are stopped.　（イメージレイヤーの合計が 200M を超えているが、すべてのコンテナが停止している。）
- C. Its image layers total no more than 200M, and no containers are running.　（イメージレイヤーの合計が 200M 以下で、実行中のコンテナがない。）
- **D. Its image layers total no more than 200M and no containers, running or stopped, exist.**　（イメージレイヤーの合計が 200M 以下で、実行中か停止中かを問わずコンテナが存在しない。）
- 正解 D（検証モデル D）
- 根拠（段落 9）：If you have no running or stopped containers and the total size of all image layers is 200M or less, the daemon switches to the containerd image store on restart.
- 解説：段落 9 によると、実行中でも停止中でもコンテナが一つもなく、イメージレイヤーの合計が 200M 以下のときに、再起動時に切り替わります。停止中のコンテナが残っていると条件を満たさないため、「実行中のコンテナがない」だけでは不十分です。また合計が 200M を超えると切り替わりません。overlay2 のデータは削除されず、ディスク上に残って見えなくなるだけです。

### 本文と和訳

### Configuration
　訳：設定

(1) To disable lazy-pulling, set the `lazy-pull` feature to `false` in `/etc/docker/daemon.json`:
　訳：遅延プルを無効にするには、`/etc/docker/daemon.json` で `lazy-pull` 機能を `false` に設定します。

```
{
  "features": {
    "containerd-snapshotter": true,
    "lazy-pull": false
  }
}
```

(2) Reload the daemon configuration to apply the setting to subsequent pulls. For images you already pulled lazily, pull them again to download the missing content.
　訳：デーモンの設定を再読み込みすると、以降のプルにこの設定が適用されます。すでに遅延プルしたイメージについては、不足している内容をダウンロードするために、もう一度プルしてください。

(3) To enable lazy pulling for a snapshotter outside the default list, set `lazy-pull` to `true` instead.
　訳：デフォルトのリストにないスナップショッターで遅延プルを有効にするには、代わりに `lazy-pull` を `true` に設定します。

### Experimental automatic migration
　訳：実験的な自動移行

(4) Docker Engine includes an experimental feature that can automatically switch to the containerd image store under certain conditions. This feature is experimental. It's provided for those who want to test it, but starting fresh is the recommended approach.
　訳：Docker Engine には、特定の条件下で containerd イメージストアへ自動的に切り替えられる実験的な機能があります。この機能は実験的です。試してみたい人向けに提供されていますが、新規に始めることが推奨されるアプローチです。

(5) > The automatic migration feature is experimental and may not work reliably in all scenarios. Create backups before attempting to use it.
　訳：自動移行機能は実験的であり、すべてのシナリオで確実に動作するとは限りません。使用を試みる前にバックアップを作成してください。

(6) To enable automatic migration, add the `containerd-migration` feature to your `/etc/docker/daemon.json`:
　訳：自動移行を有効にするには、`/etc/docker/daemon.json` に `containerd-migration` 機能を追加します。

```
{
  "features": {
    "containerd-migration": true
  }
}
```

(7) You can also set the `DOCKER_MIGRATE_SNAPSHOTTER_THRESHOLD` environment variable to make the daemon switch automatically if you have no containers and the total size of all image layers is at or below the threshold. The value is a human-readable size (for example, `200M` or `1G`). For systemd:
　訳：環境変数 `DOCKER_MIGRATE_SNAPSHOTTER_THRESHOLD` を設定することもできます。これにより、コンテナが存在せず、すべてのイメージレイヤーの合計サイズがしきい値以下の場合に、デーモンが自動的に切り替わります。値は人間が読みやすいサイズ表記です(例: `200M` や `1G`)。systemd の場合は次のとおりです。

```
$ sudo systemctl edit docker.service
```

(8) Add:
　訳：次を追加します。

```
[Service]
Environment="DOCKER_MIGRATE_SNAPSHOTTER_THRESHOLD=200M"
```

(9) If you have no running or stopped containers and the total size of all image layers is 200M or less, the daemon switches to the containerd image store on restart. Your overlay2 data remains on disk but becomes hidden.
　訳：実行中または停止中のコンテナがなく、すべてのイメージレイヤーの合計サイズが 200M 以下であれば、デーモンは再起動時に containerd イメージストアへ切り替わります。overlay2 のデータはディスク上に残りますが、見えなくなります。

### 用語集

- 段落 1：lazy-pulling（lazy-pulling）＝遅延プル(イメージの内容を必要になってから取得する方式)
- 段落 2：Reload（reload）＝再読み込みする
- 段落 2：subsequent（subsequent）＝その後の、後続の
- 段落 2：missing content（missing content）＝まだ取得されていない内容
- 段落 3：snapshotter（snapshotter）＝スナップショッター(イメージレイヤーを管理するコンポーネント)
- 段落 4：experimental（experimental）＝実験的な
- 段落 4：switch to（switch to）＝〜に切り替える
- 段落 4：starting fresh（start fresh）＝新たに最初から始めること
- 段落 5：reliably（reliably）＝確実に、安定して
- 段落 5：scenarios（scenario）＝状況、ケース
- 段落 7：threshold（threshold）＝しきい値
- 段落 7：human-readable（human-readable）＝人間が読みやすい形式の
- 段落 9：remains（remain）＝残る
- 段落 9：hidden（hidden）＝隠された、見えない

## 問題 2755：Enabling GPU access to service containers（262 語）

- Docker 公式ドキュメント（Apache-2.0）・Easy・https://github.com/docker/docs/blob/main/content/manuals/compose/how-tos/gpu-support.md

**Q1**（main_idea）What is the main purpose of this passage?
　この文章の主な目的は何ですか。
- A. It compares GPU reservations with CPU reservations in Docker Compose services.　（Docker Compose サービスにおける GPU の確保と CPU の確保を比較している。）
- **B. It explains how to give service containers access to GPU devices in a Compose file.**　（Composeファイルでサービスコンテナに GPU デバイスへのアクセスを与える方法を説明している。）
- C. It introduces the Compose Deploy specification and lists every property of it.　（Compose Deploy 仕様を紹介し、そのすべてのプロパティを列挙している。）
- D. It describes how to install GPU drivers on a Docker host from scratch.　（Docker ホストに GPU ドライバを一から導入する方法を説明している。）
- 正解 B（検証モデル B）
- 根拠（段落 2）：The examples in the following sections focus specifically on providing service containers access to GPU devices with Docker Compose.
- 解説：この文章は、Docker Compose でサービスコンテナが GPU デバイスを使えるようにする設定方法が中心です。CPU との比較は述べられていません。ドライバのインストールは前提条件として触れられるだけで、手順の説明はありません。Compose Deploy 仕様のプロパティも GPU デバイスに関するものだけで、仕様全体を列挙してはいません。

**Q2**（detail）According to the passage, what happens when the `capabilities` field is not set?
　文章によると、`capabilities` フィールドを設定しないとどうなりますか。
- A. If it is omitted, every GPU on the host is reserved for the service.　（省略すると、ホスト上のすべての GPU がそのサービス用に確保される。）
- B. If it is omitted, the service starts but runs only on the CPU.　（省略すると、サービスは起動するが CPU だけで動作する。）
- C. If it is omitted, the host's first GPU is chosen as the default device.　（省略すると、ホストの最初の GPU がデフォルトのデバイスとして選ばれる。）
- **D. If it is omitted, the service fails to deploy and an error is returned.**　（省略すると、サービスのデプロイに失敗してエラーが返される。）
- 正解 D（検証モデル D）
- 根拠（段落 5）：You must set this field in the Compose file. Otherwise, it returns an error on service deployment.
- 解説：`capabilities` は必ず設定する必要があり、設定しないとサービスのデプロイ時にエラーになります。「すべての GPU が使われる」というのは `count` や `device_ids` を指定しない場合の挙動であり、混同しやすい誤りです。CPU だけで動く、最初の GPU が選ばれるといった記述は文章にありません。

**Q3**（inference）What can be inferred about how `count` and `device_ids` should be used together?
　`count` と `device_ids` を併用することについて、何が推測できますか。
- A. Using `device_ids` makes the `capabilities` field optional for that service.　（`device_ids` を使うと、そのサービスでは `capabilities` フィールドは任意になる。）
- B. Both fields can be set for one device, and each adds its own limit.　（1つのデバイスに両方のフィールドを設定でき、それぞれが独自の制限を加える。）
- **C. A device entry should use either a number of GPUs or specific GPU IDs.**　（デバイスの設定では、GPU の数か特定の GPU ID のどちらか一方を使うべきである。）
- D. Setting `count` makes Compose ignore the `driver` field on the device.　（`count` を設定すると、Compose はそのデバイスの `driver` フィールドを無視する。）
- 正解 C（検証モデル C）
- 根拠（段落 11）：`count` and `device_ids` are mutually exclusive. You must only define one field at a time.
- 解説：`count` と `device_ids` は mutually exclusive(同時に指定できない)で、一度に1つのフィールドしか定義できません。つまり GPU の数を指定するか、特定の GPU ID を指定するかのどちらかを選ぶことになります。両方を設定できるという選択肢は、この記述に反します。`driver` が無視される、`capabilities` が任意になるといった記述は文章にありません。

### 本文と和訳

(1) Compose services can define GPU device reservations if the Docker host contains such devices and the Docker Daemon is set accordingly. For this, make sure you install the prerequisites if you haven't already done so.
　訳：Docker ホストに GPU デバイスがあり、Docker Daemon が適切に設定されている場合、Compose サービスで GPU デバイスの確保(reservation)を定義できます。そのために、まだ済ませていなければ、前提条件をインストールしてください。

(2) The examples in the following sections focus specifically on providing service containers access to GPU devices with Docker Compose.
　訳：以下のセクションの例では、Docker Compose でサービスコンテナに GPU デバイスへのアクセスを与えることに特に焦点を当てます。

### Enabling GPU access to service containers
　訳：サービスコンテナへの GPU アクセスを有効にする

(3) GPUs are referenced in a `compose.yaml` file using the device attribute from the Compose Deploy specification, within your services that need them.
　訳：GPU は、`compose.yaml` ファイル内で、GPU が必要なサービスの中に、Compose Deploy 仕様の device 属性を使って指定します。

(4) This provides more granular control over a GPU reservation as custom values can be set for the following device properties:
　訳：これにより、次のデバイスプロパティにカスタム値を設定できるため、GPU の確保をよりきめ細かく制御できます。

(5) - `capabilities`. This value is specified as a list of strings. For example, `capabilities: [gpu]`. You must set this field in the Compose file. Otherwise, it returns an error on service deployment.
　訳：`capabilities`。この値は文字列のリストとして指定します。例: `capabilities: [gpu]`。このフィールドは Compose ファイルで必ず設定する必要があります。設定しないと、サービスのデプロイ時にエラーが返されます。

(6) - `count`. Specified as an integer or the value `all`, represents the number of GPU devices that should be reserved (providing the host holds that number of GPUs). If `count` is set to `all` or not specified, all GPUs available on the host are used by default.
　訳：`count`。整数または値 `all` として指定し、確保すべき GPU デバイスの数を表します(ホストにその数の GPU があることが前提です)。`count` が `all` に設定されている場合、または指定されていない場合は、デフォルトでホストで利用可能なすべての GPU が使われます。

(7) - `device_ids`. This value, specified as a list of strings, represents GPU device IDs from the host. You can find the device ID in the output of `nvidia-smi` on the host. If no `device_ids` are set, all GPUs available on the host are used by default.
　訳：`device_ids`。この値は文字列のリストとして指定し、ホストの GPU デバイス ID を表します。デバイス ID は、ホスト上での `nvidia-smi` の出力で確認できます。`device_ids` が設定されていない場合は、デフォルトでホストで利用可能なすべての GPU が使われます。

(8) - `driver`. Specified as a string, for example `driver: 'nvidia'`
　訳：`driver`。文字列として指定します。例: `driver: 'nvidia'`

(9) - `options`. Key-value pairs representing driver specific options.
　訳：`options`。ドライバ固有のオプションを表すキーと値のペアです。

(10) > You must set the `capabilities` field. Otherwise, it returns an error on service deployment.
　訳：`capabilities` フィールドは必ず設定する必要があります。設定しないと、サービスのデプロイ時にエラーが返されます。

(11) > `count` and `device_ids` are mutually exclusive. You must only define one field at a time.
　訳：`count` と `device_ids` は同時に指定できません。一度に定義できるフィールドは1つだけです。

(12) For more information on these properties, see the Compose Deploy Specification.
　訳：これらのプロパティの詳細については、Compose Deploy Specification を参照してください。

### 用語集

- 段落 1：reservations（reservation）＝(リソースの)確保、予約
- 段落 1：accordingly（accordingly）＝それに応じて、適切に
- 段落 1：prerequisites（prerequisite）＝前提条件、事前に必要なもの
- 段落 3：referenced（reference）＝参照される、指定される
- 段落 4：granular（granular）＝きめ細かい、粒度の細かい
- 段落 5：capabilities（capability）＝機能、能力(デバイスに要求する機能の種類)
- 段落 5：Otherwise（otherwise）＝そうしないと、さもなければ
- 段落 6：integer（integer）＝整数
- 段落 6：by default（by default）＝デフォルトで、指定がなければ
- 段落 9：Key-value pairs（key-value pair）＝キーと値のペア
- 段落 11：mutually exclusive（mutually exclusive）＝互いに排他的な、同時に指定できない
- 段落 12：see（see）＝(〜を)参照する

## 問題 3633：If you can graph it, you can alert on it（212 語）

- Prometheus 公式ドキュメント（Apache-2.0）・Easy・https://github.com/prometheus/docs/blob/main/docs/practices/the_zen.md

**Q1**（main_idea）What is the main advice of the section "Symptom-based alerts for paging, cause-based for troubleshooting"?
　「Symptom-based alerts for paging, cause-based for troubleshooting」の節の主なアドバイスは何ですか。
- A. Alerts should be sent to dashboards first and only later be promoted to pages for on-call staff.　（アラートはまずダッシュボードに送り、その後でオンコール担当者へのページに格上げすべきだ。）
- **B. Alerts should focus on problems that users are actually affected by, not on internal resource levels alone.**　（アラートは、内部のリソース水準だけでなく、ユーザーが実際に影響を受ける問題に焦点を当てるべきだ。）
- C. Alerts should mainly cover CPU saturation, because users feel resource limits before anything else.　（ユーザーはリソース上限を最初に体感するので、アラートは主に CPU の飽和を対象にすべきだ。）
- D. Alerts should be configured for every internal resource metric so that no cause of failure is missed.　（障害の原因を見逃さないよう、アラートはすべての内部リソースメトリクスに設定すべきだ。）
- 正解 B（検証モデル B）
- 根拠（段落 6）：It doesn't matter if your CPU is saturated, as long as your users don't notice.
- 解説：段落 6 は「本当に重要なこと」に対してアラートを出し、CPU が飽和していてもユーザーが気づかないなら問題ではないと述べています。したがってユーザーへの影響に注目するという選択肢が正解です。すべての内部メトリクスに設定するという案や CPU 飽和を中心にする案は、この主張と逆です。ダッシュボードから段階的にページへ格上げするという内容も、本文にはありません。

**Q2**（detail）According to paragraph 7, what should happen to cause-based alerts?
　段落 7 によると、原因ベースのアラートはどう扱われるべきですか。
- A. They are checked only when the SLOs are violated by users.　（ユーザーによって SLO が違反されたときにだけ確認される。）
- **B. They are sent to dashboards or ticket queues and reviewed later.**　（ダッシュボードやチケットキューに送られ、後で確認される。）
- C. They are sent to on-call engineers at night and resolved right away.　（夜間にオンコールのエンジニアへ送られ、すぐに対処される。）
- D. They are removed once a related symptom-based alert has fired.　（関連する症状ベースのアラートが発火した時点で削除される。）
- 正解 B（検証モデル B）
- 根拠（段落 7）：they should feed into dashboards or ticket queues to be checked when needed or handled in batches at leisure.
- 解説：段落 7 によると、原因ベースのアラートは誰も起こさず、ダッシュボードやチケットキューに流れ込み、必要なときや余裕のあるときにまとめて処理されます。夜間にすぐ対応するという案は「誰も起こすべきでない」という記述に反します。アラートが削除されるという記述や、SLO 違反時にだけ確認するという記述は本文にありません。

**Q3**（vocabulary）The word "Reserve" in paragraph 7 is closest in meaning to ...
　段落 7 の「Reserve」に最も近い意味はどれですか。
- **A. to set aside**
- B. to cancel
- C. to delay
- D. to book in advance
- 正解 A（検証モデル A）
- 根拠（段落 7）：Reserve paging for symptom-based alerts that indicate user-facing impact.
- 解説：「Reserve paging for ...」は、ページング(呼び出し通知)を症状ベースのアラートのためだけに取っておく、つまり限定するという意味です。したがって「取っておく」にあたる選択肢が最も近いです。「遅らせる」や「取り消す」は文脈に合いません。「事前に予約する」は reserve の別の意味で、ここでは適切ではありません。

### 本文と和訳

### If you can graph it, you can alert on it
　訳：グラフにできるなら、アラートにもできる

(1) You can't look at dashboards 24/7. Prometheus unifies metrics, dashboarding, and alerting. PromQL is the core of every Prometheus alert, and a PromQL query is the source of any graph on a dashboard. Use it.
　訳：ダッシュボードを 24 時間 365 日見続けることはできません。Prometheus はメトリクス、ダッシュボード、アラートを一つにまとめています。PromQL はすべての Prometheus アラートの中核であり、ダッシュボード上のあらゆるグラフの元になっているのも PromQL クエリです。ぜひ活用しましょう。

### If you run it, then you should put an alert on it
　訳：運用しているなら、アラートを設定すべき

(2) Always have an alert, at least, on presence and healthiness of your targets. You can't rely on things you can't observe or take action on.
　訳：少なくとも、ターゲットが存在しているか、正常であるかについては、必ずアラートを設定してください。観測できないもの、対処できないものには頼れません。

(3) Avoid missing and unhealthy targets. Prometheus generates the `up` metric automatically for each target. Use it.
　訳：ターゲットの欠落や異常は避けましょう。Prometheus は各ターゲットに対して `up` メトリクスを自動的に生成します。これを使いましょう。

### Alerts should be urgent, important, actionable, and real
　訳：アラートは緊急で、重要で、対応可能で、現実の問題であるべき

(4) Alerts should be urgent, important, actionable, and real. As plain as it goes.
　訳：アラートは、緊急で、重要で、対応可能で、現実の問題であるべきです。これ以上ないほど単純な話です。

(5) And don't over alert, alert-fatigue is real.
　訳：そして、アラートを出しすぎないでください。アラート疲れは現実にあります。

### Symptom-based alerts for paging, cause-based for troubleshooting
　訳：ページングには症状ベースのアラート、トラブルシューティングには原因ベースのアラート

(6) Similar to Measure what users care about, alert on what really matters. It doesn't matter if your CPU is saturated, as long as your users don't notice. Let your SLOs guide your alerting.
　訳：「ユーザーが気にすることを測定する」と同様に、本当に重要なことに対してアラートを出しましょう。ユーザーが気づかない限り、CPU が飽和していても問題ではありません。SLO をアラート設計の指針にしましょう。

(7) Not every alert needs to page someone. Cause-based alerts shouldn't wake anyone up—they should feed into dashboards or ticket queues to be checked when needed or handled in batches at leisure. Reserve paging for symptom-based alerts that indicate user-facing impact.
　訳：すべてのアラートが誰かをページする必要はありません。原因ベースのアラートは誰も起こすべきではなく、ダッシュボードやチケットキューに流し、必要なときに確認したり、余裕のあるときにまとめて処理したりすればよいのです。ページングは、ユーザーに影響が及ぶことを示す症状ベースのアラートのために取っておきましょう。

(8) For more context My Philosophy on Alerting.
　訳：さらに詳しい背景については、「My Philosophy on Alerting」を参照してください。

### 用語集

- 段落 1：unifies（unify）＝統合する、一つにまとめる
- 段落 2：healthiness（healthiness）＝正常に動作している状態、健全性
- 段落 2：targets（target）＝監視対象(Prometheus がメトリクスを収集する対象)
- 段落 2：rely on（rely on）＝〜に頼る、〜を当てにする
- 段落 2：observe（observe）＝観測する、監視して状態を把握する
- 段落 4：actionable（actionable）＝対応可能な、具体的な行動につながる
- 段落 4：As plain as it goes（as plain as it goes）＝これ以上ないほど単純だ
- 段落 5：over alert（over-alert）＝アラートを出しすぎる
- 段落 5：alert-fatigue（alert fatigue）＝アラート疲れ(通知が多すぎて対応が鈍ること)
- 段落 6：saturated（saturated）＝飽和した、使用率が限界に達した
- 段落 6：as long as（as long as）＝〜である限り、〜さえすれば
- 段落 7：page（page）＝(ページャーなどで)呼び出し通知を送る
- 段落 7：wake anyone up（wake up）＝誰かを起こす
- 段落 7：feed into（feed into）＝〜に流れ込む、〜に送られる
- 段落 7：in batches（in batches）＝まとめて、一括で
- 段落 7：at leisure（at leisure）＝時間のあるときに、急がずに
- 段落 7：Reserve（reserve）＝〜のために取っておく、限定する
- 段落 7：user-facing（user-facing）＝ユーザーから見える、ユーザーに影響が及ぶ

## 問題 3630：Instrument first, ask questions later（252 語）

- Prometheus 公式ドキュメント（Apache-2.0）・Easy・https://github.com/prometheus/docs/blob/main/docs/practices/the_zen.md

**Q1**（main_idea）What is the main message of the section "Instrument first, ask questions later"?
　「Instrument first, ask questions later」のセクションの主なメッセージは何ですか。
- A. Focus on CPU and database metrics first, because users care about them most directly.　（ユーザーが最も直接的に気にかけているので、まずCPUとデータベースのメトリクスに注力する。）
- B. Record metrics early, but skip labels because they make each metric expensive.　（メトリクスは早めに記録するが、ラベルは各メトリクスを高コストにするので使わない。）
- **C. Record rich, labeled metrics early, since future questions cannot be predicted.**　（将来どんな疑問が出るかは予測できないので、ラベル付きの豊富なメトリクスを早めに記録する。）
- D. Add metrics when a specific question arises, since labeled metrics are costly to store.　（特定の疑問が出てきた時点でメトリクスを追加する。ラベル付きメトリクスは保存コストが高いからだ。）
- 正解 C（検証モデル C）
- 根拠（段落 2）：During development you will never know what questions you need to ask later.
- 解説：段落 2 は、開発中には後でどんな疑問が出るか分からないので、早い段階でラベルも活用して十分に計装すべきだと述べています。「特定の疑問が出てから追加する」は見出しの趣旨と逆です。「まずCPUとデータベース」は、ユーザーが気にする点を測る段落 4 の内容とずれています。「ラベルを使わない」は、ラベルなしのメトリクスは安価で、ラベルは惜しみなく使うという記述と矛盾します。

**Q2**（detail）According to paragraph 6, why should you still measure internal metrics such as CPU saturation?
　段落 6 によると、CPU saturation のような内部メトリクスをそれでも計測すべきなのはなぜですか。
- A. They show what users experience, such as whether a requested page loads.　（リクエストしたページが表示されるかなど、ユーザーが体験する内容を示す。）
- B. They replace latency and availability metrics once a system grows large.　（システムが大きくなれば、レイテンシや可用性のメトリクスの代わりになる。）
- C. Users mainly care about them, so they should drive alerting ahead of latency.　（ユーザーが主に気にかけているので、レイテンシよりも先にアラートの基準とすべきだ。）
- **D. They help with investigating faults and with estimating how much capacity will be needed.**　（障害の調査や、どれだけの処理能力が必要になるかの見積もりに役立つ。）
- 正解 D（検証モデル D）
- 根拠（段落 6）：You should still measure internal metrics like database availability and CPU saturation—use them for troubleshooting and capacity planning.
- 解説：段落 6 によると、データベースの可用性やCPU飽和度のような内部メトリクスは、トラブルシューティングとキャパシティプランニングに使います。「レイテンシより先にアラートの基準にする」や「レイテンシや可用性の代わりになる」は、ユーザー視点の指標を重視する段落 4 と矛盾します。「ユーザーが体験する内容を示す」は、内部メトリクスではなくレイテンシや可用性などユーザー視点の指標の説明です。

**Q3**（vocabulary）The phrase "mindful of" in paragraph 2 is closest in meaning to ...
　段落 2 の「mindful of」に最も近い意味はどれですか。
- **A. aware of and careful about**
- B. unable to predict
- C. eager to maximize
- D. required to remove
- 正解 A（検証モデル A）
- 根拠（段落 2）：Use them generously, but be mindful of cardinality when adding labels.
- 解説：「be mindful of 〜」は「〜に注意を払う、意識する」という意味です。ラベルは惜しみなく使うべきだが、カーディナリティには気をつけよ、という文脈に合います。「unable to predict」（予測できない）・「eager to maximize」（最大にしたがる）・「required to remove」（外さなければならない）は、ラベルは使いつつカーディナリティに気をつけるという文脈に合いません。

### 本文と和訳

(1) The Zen of Prometheus is a beginner-friendly set of core values and guidelines for instrumenting your applications and writing idiomatic alerts using Prometheus. This is a document that's intended to be maintained by the Prometheus community. Feel free to contribute.
　訳：Zen of Prometheus は、アプリケーションを計装し、Prometheus を使って慣用的なアラートを書くための、初心者にも優しい中核的な価値観とガイドラインの集まりです。このドキュメントは Prometheus コミュニティによってメンテナンスされることを意図しています。お気軽にコントリビュートしてください。

### Instrument first, ask questions later
　訳：まず計装し、疑問は後から考える

(2) During development you will never know what questions you need to ask later. Software needs good instrumentation, it's not optional. A metric without labels is cheap. Use them generously, but be mindful of cardinality when adding labels.
　訳：開発中には、後でどんな疑問を投げかける必要が出てくるのか、決して分かりません。ソフトウェアには優れた計装が必要で、それは任意ではありません。ラベルのないメトリクスは安価です。ラベルは惜しみなく使いましょう。ただし、ラベルを追加するときはカーディナリティに注意してください。

(3) The first and most important rule—if you have to remember only one thing, remember this one. Instrument all the things.
　訳：最初にして最も重要なルールです。覚えておくのが1つだけなら、これを覚えてください。あらゆるものを計装しましょう。

### Measure what users care about
　訳：ユーザーが気にかけることを測る

(4) Do your users care if your database servers are down? Do they care about your CPU saturation? Yes, but not directly—they care about what they experience. They care about whether they can access the page they requested and whether their results are fresh. Think in terms of latencies and availability. Let your SLOs guide your instrumentation and alerting.
　訳：ユーザーはデータベースサーバーがダウンしているかどうかを気にするでしょうか。CPU の飽和度を気にするでしょうか。気にはしますが、直接ではありません。ユーザーが気にするのは、自分が何を体験するかです。リクエストしたページにアクセスできるか、結果が新しいか、といったことです。レイテンシと可用性の観点で考えましょう。SLO を計装とアラートの指針にしてください。

(5) RED, USE and The Four Golden Signals are known frameworks to get you started.
　訳：RED、USE、The Four Golden Signals は、始めるのに役立つ、よく知られたフレームワークです。

(6) You should still measure internal metrics like database availability and CPU saturation—use them for troubleshooting and capacity planning.
　訳：データベースの可用性や CPU の飽和度のような内部メトリクスも、やはり計測すべきです。トラブルシューティングやキャパシティプランニングに使いましょう。

```
Use causal metrics to answer why something is broken.
```

### Labels are the new hierarchies
　訳：ラベルは新しい階層構造である

(7) Labels are the new hierarchies, yet more powerful and flexible. Labels are what make Prometheus strong. Using labels, one can group and aggregate measurements afterwards. Slice and dice using labels. Remember Instrument first, ask questions later, provide as much context as possible. However, you have to use labels with care.
　訳：ラベルは新しい階層構造であり、しかもより強力で柔軟です。ラベルこそが Prometheus を強力にしています。ラベルを使えば、後から計測値をグループ化したり集計したりできます。ラベルを使って、さまざまな切り口でデータを分析しましょう。「まず計装し、疑問は後から考える」ことを思い出し、できるだけ多くのコンテキストを提供してください。ただし、ラベルは注意して使う必要があります。

### 用語集

- 段落 1：instrumenting（instrument）＝(アプリケーションに)メトリクスを計測・収集するコードを組み込む
- 段落 1：idiomatic（idiomatic）＝その技術らしい定石に沿った、慣用的な
- 段落 1：Feel free to（feel free to）＝遠慮なく〜してください
- 段落 2：instrumentation（instrumentation）＝計装(メトリクスを取得するための仕組みやコード)
- 段落 2：generously（generously）＝惜しみなく、たっぷりと
- 段落 2：mindful of（mindful of）＝〜に注意を払って、〜を意識して
- 段落 2：cardinality（cardinality）＝カーディナリティ(ラベルの値の組み合わせの種類の多さ)
- 段落 4：care about（care about）＝〜を気にかける、重視する
- 段落 4：saturation（saturation）＝飽和(リソースが限界近くまで使われている状態)
- 段落 4：Think in terms of（think in terms of）＝〜の観点で考える
- 段落 4：latencies（latency）＝レイテンシ、応答の遅延時間
- 段落 4：availability（availability）＝可用性(サービスが使える状態であること)
- 段落 6：troubleshooting（troubleshooting）＝トラブルシューティング、問題の原因調査と解決
- 段落 6：capacity planning（capacity planning）＝キャパシティプランニング、必要な処理能力の見積もりと計画
- 段落 7：hierarchies（hierarchy）＝階層構造
- 段落 7：aggregate（aggregate）＝集計する、まとめる
- 段落 7：Slice and dice（slice and dice）＝データをさまざまな切り口で分割・分析する

## 問題 5826：Build Phases（218 語）

- Travis CI 公式ドキュメント（MIT）・Easy・https://github.com/travis-ci/docs-travis-ci-com/blob/master/user/caching.md

**Q1**（main_idea）What is the main purpose of this passage?
　この文章の主な目的は何ですか。
- A. How to remove unused gems with `bundle clean` before the `script` phase of the build starts.　（ビルドの `script` フェーズが始まる前に、`bundle clean` で不要な gem を削除する方法。）
- B. How to make Travis CI mark a job as failed when the cache upload does not succeed.　（キャッシュのアップロードが成功しなかったとき、Travis CI にジョブを失敗として扱わせる方法。）
- C. How to replace Bundler with another dependency manager in Ruby and Objective-C projects.　（Ruby や Objective-C のプロジェクトで、Bundler を別の依存関係管理ツールに置き換える方法。）
- **D. How to shorten Travis CI builds by caching Bundler dependencies and handling where they are stored.**　（Bundler の依存パッケージをキャッシュし、その保存場所を扱うことで Travis CI のビルドを短縮する方法。）
- 正解 D（検証モデル D）
- 根拠（段落 3）：Caching the bundle between builds drastically reduces the time a build takes to run.
- 解説：この文書は、Bundler のキャッシュを有効にしてビルド時間を大幅に減らす方法と、キャッシュ対象のパスの決まり方を説明しています。キャッシュのアップロード失敗はジョブの失敗にならないと述べられているので、失敗扱いにする方法というのは誤りです。Bundler を置き換える話は出てきません。`bundle clean` はキャッシュのアップロード前に実行されるもので、`script` フェーズの前ではなく、文書の主題でもありません。

**Q2**（detail）What path does Travis CI use when the custom Bundler arguments include `--deployment` but not `--path`?
　カスタムの Bundler 引数に `--deployment` が含まれ、`--path` が含まれない場合、Travis CI はどのパスを使いますか。
- A. It uses the directory listed under `cache.directories` in the `.travis.yml` file.　（`.travis.yml` ファイルの `cache.directories` に記載されたディレクトリを使う。）
- B. It skips caching the bundle because no explicit path was given in the custom arguments.　（カスタム引数に明示的なパスが指定されていないため、バンドルのキャッシュを行わない。）
- C. It reads the `BUNDLE_PATH` environment variable and uses the directory stored in that variable.　（`BUNDLE_PATH` 環境変数を読み取り、その変数に格納されたディレクトリを使う。）
- **D. It falls back to the `vendor/bundle` directory as the default location.**　（デフォルトの場所として `vendor/bundle` ディレクトリを使う。）
- 正解 D（検証モデル D）
- 根拠（段落 7）：If `--path` is missing but `--deployment` is present, it will use `vendor/bundle`.
- 解説：段落 7 に、`--path` がなく `--deployment` がある場合は `vendor/bundle` を使うとあります。`BUNDLE_PATH` を参照するのは、どちらのオプションもない場合に Travis CI が `--path` を自動で追加するときです(段落 8)。キャッシュをやめるという記述はありません。`cache.directories` は install ステップを上書きした場合の対処として出てくるもので、このパス決定とは別の話です。

**Q3**（vocabulary）The phrase "get around" in paragraph 12 is closest in meaning to ...
　段落 12 の「get around」に最も近い意味はどれですか。
- A. delay
- **B. avoid**
- C. fix
- D. move through
- 正解 B（検証モデル B）
- 根拠（段落 12）：In the cases where this is not desirable, you can specify arbitrary directories to get around it.
- 解説：「get around it」は、望ましくない `bundle clean` の動作を、任意のディレクトリを指定することで回避するという意味なので、「avoid」が最も近いです。「delay」（遅らせる）・「fix」（直す）・「move through」（通り抜ける）では、望ましくない `bundle clean` を避けるという文脈になりません。

### 本文と和訳

### Build Phases
　訳：ビルドフェーズ

(1) Travis CI uploads the cache after the `script` phase of the build, but before either `after_success` or `after_failure`.
　訳：Travis CI は、ビルドの `script` フェーズの後、`after_success` や `after_failure` より前にキャッシュをアップロードします。

(2) > Failure to upload the cache does not mark the job as failed.
　訳：キャッシュのアップロードに失敗しても、ジョブは失敗とは見なされません。

### Bundler
　訳：Bundler

(3) On Ruby and Objective-C projects, installing dependencies via Bundler can make up a large portion of the build duration. Caching the bundle between builds drastically reduces the time a build takes to run.
　訳：Ruby や Objective-C のプロジェクトでは、Bundler による依存パッケージのインストールがビルド時間の大きな割合を占めることがあります。ビルド間でバンドルをキャッシュすると、ビルドの実行時間を大幅に短縮できます。

### Enable Bundler caching
　訳：Bundler のキャッシュを有効にする

(4) To enable Bundler caching in your `.travis.yml`:
　訳：`.travis.yml` で Bundler のキャッシュを有効にするには、次のようにします。

```
language: ruby
cache: bundler
```

(5) Whenever you update your bundle, Travis CI will also update the cache.
　訳：バンドルを更新するたびに、Travis CI はキャッシュも更新します。

### Determine the bundle path
　訳：バンドルのパスを決定する

(6) Travis CI tries its best to determine the path bundler uses for storing dependencies.
　訳：Travis CI は、Bundler が依存パッケージの保存に使うパスを、できる限り割り出そうとします。

(7) If you have custom Bundler arguments, and these include the `--path` option, Travis CI will use that path. If `--path` is missing but `--deployment` is present, it will use `vendor/bundle`.
　訳：カスタムの Bundler 引数があり、その中に `--path` オプションが含まれている場合、Travis CI はそのパスを使います。`--path` がなく `--deployment` がある場合は、`vendor/bundle` を使います。

(8) Otherwise, it will automatically add the `--path` option. In this case it will either use the value of the environment variable `BUNDLE_PATH` or, if it is missing, `vendor/bundle`.
　訳：それ以外の場合は、`--path` オプションを自動的に追加します。この場合、環境変数 `BUNDLE_PATH` の値を使い、それがなければ `vendor/bundle` を使います。

### Cache and override the install step
　訳：install ステップを上書きする場合のキャッシュ

(9) Overriding the `install` step may cause the directive `cache: bundler` to miss the directory. In this case, observe where Bundler is installing the gems, and cache that directory using cache.directories.
　訳：`install` ステップを上書きすると、`cache: bundler` という指定がディレクトリを見逃してしまうことがあります。その場合は、Bundler が gem をどこにインストールしているかを確認し、cache.directories を使ってそのディレクトリをキャッシュしてください。

### Bundle Clean up
　訳：Bundle のクリーンアップ

(10) When you use
　訳：次の設定を使用すると、

```
cache: bundler
```

(11) The command `bundle clean` is executed before the cache is uploaded.
　訳：キャッシュがアップロードされる前に、`bundle clean` コマンドが実行されます。

(12) In the cases where this is not desirable, you can specify arbitrary directories to get around it.
　訳：これが望ましくない場合は、任意のディレクトリを指定することで回避できます。

### 用語集

- 段落 3：dependencies（dependency）＝依存パッケージ、依存関係
- 段落 3：make up（make up）＝(割合・部分)を占める、構成する
- 段落 3：portion（portion）＝一部、割合
- 段落 3：drastically（drastically）＝大幅に、劇的に
- 段落 6：tries its best（try one's best）＝最善を尽くす
- 段落 6：determine（determine）＝(値や場所を)特定する、割り出す
- 段落 7：custom（custom）＝独自の、カスタムの
- 段落 8：Otherwise（otherwise）＝そうでなければ、それ以外の場合は
- 段落 9：Overriding（override）＝(既定の動作を)上書きする、置き換える
- 段落 9：directive（directive）＝指示、設定項目(設定ファイル内の命令)
- 段落 9：observe（observe）＝観察して確認する
- 段落 12：desirable（desirable）＝望ましい
- 段落 12：arbitrary（arbitrary）＝任意の
- 段落 12：get around（get around）＝(問題・制約)を回避する

## 問題 5930：Default CPU Architecture（284 語）

- Travis CI 公式ドキュメント（MIT）・Easy・https://github.com/travis-ci/docs-travis-ci-com/blob/master/user/multi-cpu-architectures.md

**Q1**（main_idea）What is the main purpose of this passage?
　この文章の主な目的は何ですか。
- A. It compares the build speed of `amd64` with `ppc64le`, `s390x` and `arm64` jobs.　（`amd64` と `ppc64le`、`s390x`、`arm64` のジョブのビルド速度を比較している。）
- **B. It describes how to find out and choose the CPU architecture that build jobs run on.**　（ビルドジョブが実行されるCPUアーキテクチャを確認する方法と選択する方法を説明している。）
- C. It lists the default environment variables that Travis CI sets for each build job.　（Travis CIが各ビルドジョブに設定するデフォルトの環境変数を一覧にしている。）
- D. It explains how to move existing builds from LXD containers to full virtual machines.　（既存のビルドをLXDコンテナからフルの仮想マシンへ移行する方法を説明している。）
- 正解 B（検証モデル B）
- 根拠（段落 7）：To enable testing on multiple CPU architectures, add the `arch` key to your `.travis.yml`:
- 解説：この文章はデフォルトのアーキテクチャ、ジョブのアーキテクチャの確認方法、`arch` キーによる複数アーキテクチャでのテスト設定を説明しています。環境変数 `$TRAVIS_CPU_ARCH` は確認方法の一つとして触れられるだけで、一覧の提示が目的ではありません。速度比較の記述はありません。また、`amd64` がフルVMからLXD準拠イメージへ移る予定という記述はありますが、既存ビルドをLXDからVMへ移す方法の説明ではなく、向きも逆です。

**Q2**（detail）According to paragraph 11, how is the target environment for `arm64-graviton2` builds chosen?
　段落 11 によると、`arm64-graviton2` のビルドの実行環境はどのように選ばれますか。
- **A. The `virt` key picks whether a job runs on a complete VM or inside an LXD container.**　（`virt` キーが、ジョブを完全なVMで実行するかLXDコンテナ内で実行するかを決める。）
- B. The `virt: lxd` value sends a job to a complete VM, and `virt: vm` sends it to an LXD container.　（`virt: lxd` の値はジョブを完全なVMに送り、`virt: vm` はLXDコンテナに送る。）
- C. The `os` key picks whether a job runs on a complete VM or inside an LXD container.　（`os` キーが、ジョブを完全なVMで実行するかLXDコンテナ内で実行するかを決める。）
- D. The `dist` key picks whether a job runs on a complete VM or inside an LXD container.　（`dist` キーが、ジョブを完全なVMで実行するかLXDコンテナ内で実行するかを決める。）
- 正解 A（検証モデル A）
- 根拠（段落 11）：A `virt: vm` routes build jobs to a full virtual machine setup while `virt: lxd` routes build jobs to an LXD container setup.
- 解説：段落 11 によれば、`arm64-graviton2` では `virt` キーで対象環境を明示的に指定します。`dist` は選択できるLXDイメージを変えるためのキーで、VMかコンテナかを決めるものではありません。`os` は Linux を指定するキーです。また、`virt: vm` がフルVM、`virt: lxd` がLXDコンテナに振り分けるので、値の対応を逆にした選択肢も誤りです。

**Q3**（vocabulary）The word "explicitly" in paragraph 11 is closest in meaning to ...
　段落 11 の「explicitly」に最も近い意味はどれですか。
- A. by default without any setup
- B. after a later update
- **C. in a clear and direct way**
- D. only for a short time
- 正解 C（検証モデル C）
- 根拠（段落 11）：You need to explicitly set the target environment by using `virt` key.
- 解説：「explicitly」は「明示的に、はっきりと」の意味です。この文では、デフォルトに任せず `virt` キーで対象環境を自分で直接指定する必要があると述べています。「by default without any setup」は逆の意味で、「after a later update」「only for a short time」は時期と期間の話なので、`virt` キーで自分で指定するという文脈に合いません。

### 本文と和訳

### Default CPU Architecture
　訳：デフォルトのCPUアーキテクチャ

(1) The default CPU architecture used in Travis CI builds is `amd64`. It is used when no `arch` key is present.
　訳：Travis CIのビルドで使われるデフォルトのCPUアーキテクチャは `amd64` です。`arch` キーが指定されていない場合に使われます。

### Identify Build Jobs CPU Architecture
　訳：ビルドジョブのCPUアーキテクチャを確認する

(2) You can identify for which CPU architecture a build job is run via
　訳：ビルドジョブがどのCPUアーキテクチャで実行されるかは、次の方法で確認できます。

(3) - GUI
　訳：GUI

(4) - in the build job list, there's a specific label and architecture name based on `arch` tag value
　訳：ビルドジョブの一覧には、`arch` タグの値に基づいた専用のラベルとアーキテクチャ名が表示されます。

(5) - in the build job view, the same specific label is displayed near the operating system identifier
　訳：ビルドジョブの詳細画面では、同じ専用ラベルがオペレーティングシステムの識別子の近くに表示されます。

(6) - A default environmental variable printed out during your build job: `$TRAVIS_CPU_ARCH` (for a complete list of available default environmental variables please see our Environment Variables - Default Environment Variables documentation.
　訳：ビルドジョブ中に出力されるデフォルトの環境変数 `$TRAVIS_CPU_ARCH`(利用可能なデフォルトの環境変数の一覧については、Environment Variables - Default Environment Variables のドキュメントを参照してください。)

### Test on Multiple CPU Architectures
　訳：複数のCPUアーキテクチャでテストする

(7) To enable testing on multiple CPU architectures, add the `arch` key to your `.travis.yml`:
　訳：複数のCPUアーキテクチャでのテストを有効にするには、`.travis.yml` に `arch` キーを追加します。

```
arch:
  - amd64
  - ppc64le
  - s390x
  - arm64  # please note arm64-graviton2 requires explicit virt: [lxd|vm] tag so it's recommended for jobs.include, see below
os: linux  # different CPU architectures are only supported on Linux
```

(8) If you are already using a build matrix to test multiple versions, the `arch` key also multiplies the matrix.
　訳：すでにビルドマトリックスを使って複数のバージョンをテストしている場合、`arch` キーによってもマトリックスが掛け合わされて増えます。

(9) - The `ppc64le` (IBM Power) and `s390x` (IBM Z) build jobs are run in an LXD compliant Linux OS image.
　訳：`ppc64le`(IBM Power)と `s390x`(IBM Z)のビルドジョブは、LXD準拠のLinux OSイメージ上で実行されます。

(10) - The `arm64` CPU architecture build job is run in an LXD compliant Linux OS image.
　訳：`arm64` CPUアーキテクチャのビルドジョブは、LXD準拠のLinux OSイメージ上で実行されます。

(11) - The `arm64-graviton2` architecture builds can be run on both LXD and regular 'full VM' environments. You need to explicitly set the target environment by using `virt` key. A `virt: vm` routes build jobs to a full virtual machine setup while `virt: lxd` routes build jobs to an LXD container setup.
　訳：`arm64-graviton2` アーキテクチャのビルドは、LXDと通常の「フルVM」環境の両方で実行できます。`virt` キーを使って対象環境を明示的に指定する必要があります。`virt: vm` はビルドジョブをフル仮想マシン環境に振り分け、`virt: lxd` はLXDコンテナ環境に振り分けます。

(12) - The default LXD image supported by Travis CI is Ubuntu Xenial 16.04 and by using `dist` you can select different supported LXD images. Also see our CI Environment Overview - Virtualisation Environment vs Operating System documentation. The LXD host, on which LXD-based builds are run, is on Ubuntu 18.04.
　訳：Travis CIがサポートするデフォルトのLXDイメージは Ubuntu Xenial 16.04 で、`dist` を使うとサポートされている別のLXDイメージを選択できます。CI Environment Overview - Virtualisation Environment vs Operating System のドキュメントも参照してください。LXDベースのビルドが実行されるLXDホストは Ubuntu 18.04 です。

(13) - The amd64 CPU architecture build job currently runs as a regular 'full VM' and will be transitioned to an LXD compliant Linux OS image usage over time.
　訳：`amd64` CPUアーキテクチャのビルドジョブは現在、通常の「フルVM」として実行されており、今後時間をかけてLXD準拠のLinux OSイメージの利用へ移行される予定です。

### 用語集

- 段落 2：identify（identify）＝特定する、見分ける
- 段落 4：label（label）＝ラベル、表示タグ
- 段落 4：based on（based on）＝〜に基づいた
- 段落 6：environmental variable（environmental variable）＝環境変数
- 段落 6：printed out（print out）＝出力される、表示される
- 段落 7：enable（enable）＝可能にする、有効にする
- 段落 8：build matrix（build matrix）＝ビルドマトリックス(条件の組み合わせごとに複数のジョブを実行する仕組み)
- 段落 8：multiplies（multiply）＝(組み合わせにより)数を増やす、掛け合わせる
- 段落 9：compliant（compliant）＝準拠した、対応した
- 段落 11：explicitly（explicitly）＝明示的に、はっきりと
- 段落 11：routes（route）＝(ジョブを)振り分ける、送る
- 段落 11：container（container）＝コンテナ
- 段落 12：host（host）＝ホスト(コンテナを動かす側のマシン)
- 段落 13：transitioned（transition）＝移行される
- 段落 13：over time（over time）＝時間をかけて、徐々に
